package me.terradecile;

import static org.springframework.http.HttpStatus.*;

import com.fasterxml.jackson.databind.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.core.env.Environment;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

@org.springframework.context.annotation.Profile("!cluster | payment")
@RestController
@RequestMapping("/api")
class Billing {

  final JdbcTemplate db;
  final Access access;
  final ObjectMapper json;
  final String secret, key, base, starter, pro;
  final RestClient api;

  Billing(
    Environment env,
    Access access,
    ObjectMapper json,
    JdbcTemplate db,
    RestClient.Builder builder
  ) {
    this.access = access;
    this.json = json;
    this.db = db;
    key = env.getProperty("STRIPE_SECRET_KEY", "");
    secret = env.getProperty("STRIPE_WEBHOOK_SECRET", "");
    base = env.getProperty("PUBLIC_URL", "");
    starter = env.getProperty("STRIPE_STARTER_PRICE", "");
    pro = env.getProperty("STRIPE_PRO_PRICE", "");
    api = builder
      .baseUrl("https://api.stripe.com/v1")
      .defaultHeader("Authorization", "Bearer " + key)
      .defaultHeader("Stripe-Version", "2024-06-20")
      .build();
  }

  boolean ready() {
    return (
      key.startsWith("sk_") &&
      secret.startsWith("whsec_") &&
      starter.startsWith("price_") &&
      pro.startsWith("price_") &&
      !starter.equals(pro) &&
      base.matches("https://[a-zA-Z0-9.:-]+")
    );
  }

  JsonNode post(String path, Map<String, String> params, String id) {
    var form = new LinkedMultiValueMap<String, String>();
    params.forEach(form::add);
    return api
      .post()
      .uri(path)
      .header("Idempotency-Key", id)
      .contentType(MediaType.APPLICATION_FORM_URLENCODED)
      .body(form)
      .retrieve()
      .body(JsonNode.class);
  }

  record Purchase(String plan) {}

  @PostMapping("/billing/checkout")
  Map<String, String> checkout(Principal p, @RequestBody Purchase request) {
    var u = access.who(p);
    if (!ready()) throw new ResponseStatusException(SERVICE_UNAVAILABLE);
    if (
      !Set.of("STARTER", "PRO").contains(Objects.toString(request.plan, ""))
    ) throw new ResponseStatusException(BAD_REQUEST);
    var row = db.queryForMap("select * from orgs where id=?", u.org());
    String customer = (String) row.get("stripe_customer");
    if (customer == null) {
      customer = post(
        "/customers",
        Map.of("email", u.email(), "metadata[org]", u.org()),
        "customer-" + u.org()
      )
        .required("id")
        .asText();
      db.update(
        "update orgs set stripe_customer=? where id=?",
        customer,
        u.org()
      );
    }
    JsonNode result;
    if (row.get("subscription") != null) {
      result = post(
        "/billing_portal/sessions",
        Map.of("customer", customer, "return_url", base + "/#account"),
        UUID.randomUUID().toString()
      );
    } else {
      String price = switch (Objects.toString(request.plan, "")) {
        case "STARTER" -> starter;
        case "PRO" -> pro;
        default -> throw new ResponseStatusException(BAD_REQUEST);
      };
      if (
        price.equals(starter) &&
        db.queryForObject(
          "select count(*) from members where org=? and enabled=true",
          Integer.class,
          u.org()
        ) > 5
      ) throw new ResponseStatusException(CONFLICT);
      JsonNode details = api
        .get()
        .uri("/prices/{id}", price)
        .retrieve()
        .body(JsonNode.class);
      if (
        !details.path("active").asBoolean() ||
        !"usd".equals(details.path("currency").asText()) ||
        details.path("unit_amount").asInt() !=
          (price.equals(starter) ? 4900 : 14900) ||
        !"month".equals(details.at("/recurring/interval").asText()) ||
        details.at("/recurring/interval_count").asInt() != 1
      ) throw new ResponseStatusException(SERVICE_UNAVAILABLE);
      result = post(
        "/checkout/sessions",
        Map.of(
          "customer",
          customer,
          "mode",
          "subscription",
          "line_items[0][price]",
          price,
          "line_items[0][quantity]",
          "1",
          "success_url",
          base + "/#paid",
          "cancel_url",
          base + "/#account",
          "subscription_data[metadata][org]",
          u.org()
        ),
        u.org() + "-" + price + "-" + Access.now() / 1800
      );
    }
    return Map.of("url", result.required("url").asText());
  }

  static boolean signed(
    String payload,
    String signature,
    String secret,
    long time
  ) {
    try {
      String[] pieces = signature.split(",");
      long t = Long.parseLong(
        Arrays.stream(pieces)
          .filter(x -> x.startsWith("t="))
          .findFirst()
          .orElseThrow()
          .substring(2)
      );
      if (t < time - 300 || t > time + 300) return false;
      var mac = Mac.getInstance("HmacSHA256");
      mac.init(
        new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256")
      );
      byte[] expected = mac.doFinal(
        (t + "." + payload).getBytes(StandardCharsets.UTF_8)
      );
      for (String piece : pieces)
        if (
          piece.startsWith("v1=") &&
          MessageDigest.isEqual(
            expected,
            HexFormat.of().parseHex(piece.substring(3))
          )
        ) return true;
    } catch (Exception invalid) {
      return false;
    }
    return false;
  }

  @PostMapping("/stripe/webhook")
  @org.springframework.transaction.annotation.Transactional
  void webhook(
    @RequestHeader("Stripe-Signature") String signature,
    @RequestBody String payload
  ) throws Exception {
    if (
      !ready() || !signed(payload, signature, secret, Access.now())
    ) throw new ResponseStatusException(BAD_REQUEST);
    var event = json.readTree(payload);
    if (
      !event.path("type").asText().startsWith("customer.subscription.")
    ) return;
    String customer = event.at("/data/object/customer").asText();
    var orgs = db.queryForList(
      "select id from orgs where stripe_customer=? for update",
      String.class,
      customer
    );
    if (orgs.isEmpty()) return;
    String org = orgs.getFirst(),
      tier = "TRIAL",
      subscription = null;
    long until = 0;
    var subscriptions = api
      .get()
      .uri("/subscriptions?customer={id}&status=all&limit=100", customer)
      .retrieve()
      .body(JsonNode.class)
      .required("data");
    for (var sub : subscriptions) {
      if (!org.equals(sub.at("/metadata/org").asText())) continue;
      String status = sub.required("status").asText(),
        price = sub.at("/items/data/0/price/id").asText();
      if (!price.equals(pro) && !price.equals(starter)) continue;
      if (
        Set.of("past_due", "unpaid", "paused").contains(status)
      ) subscription = sub.required("id").asText();
      if (!"active".equals(status)) continue;
      subscription = sub.required("id").asText();
      tier = price.equals(pro) ? "PRO" : "STARTER";
      until = sub.required("current_period_end").asLong();
      break;
    }
    db.update(
      "update orgs set tier=?,paid_until=?,subscription=? where id=?",
      tier,
      until,
      subscription,
      org
    );
    access.emit(org, "subscription.updated");
  }
}
