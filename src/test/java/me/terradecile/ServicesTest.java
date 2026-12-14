package me.terradecile;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest(
  properties = {
    "spring.datasource.url=jdbc:h2:mem:roles;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE",
    "TERRA_AI_KEY=",
    "STRIPE_SECRET_KEY=",
  }
)
@AutoConfigureMockMvc
class ServicesTest {

  @Autowired
  JdbcTemplate db;

  @Autowired
  ObjectMapper json;

  @Autowired
  Access access;

  @Autowired
  BCryptPasswordEncoder encoder;

  void seed(String id) {
    db.update("insert into orgs(id,trial_until) values(?,0)", id);
    db.update(
      "insert into members(email,org,display_name,password_hash,access_role) values(?,?,'User','x','ADMIN')",
      id + "@example.org",
      id
    );
  }

  @Test
  void recoverOnce() {
    seed("recover");
    var env = new MockEnvironment().withProperty(
      "SMTP_FROM",
      "team@example.org"
    );
    env.setActiveProfiles("prod");
    var mail = mock(JavaMailSender.class);
    var factory =
      new org.springframework.beans.factory.support.DefaultListableBeanFactory();
    factory.registerSingleton("mockMail", mail);
    var v = new Verification(
      db,
      factory.getBeanProvider(JavaMailSender.class),
      env,
      encoder
    );
    v.send(new Verification.Address("recover@example.org", "reset"));
    var sent = org.mockito.ArgumentCaptor.forClass(
      org.springframework.mail.SimpleMailMessage.class
    );
    verify(mail).send(sent.capture());
    String code = sent.getValue().getText().split(" ")[1];
    var request = new Verification.Recovery(
      "recover@example.org",
      "new-password-sample",
      code
    );
    v.reset(request);
    assertThrows(ResponseStatusException.class, () -> v.reset(request));
    assertEquals(
      1,
      db.queryForObject(
        "select auth_version from members where org='recover'",
        Integer.class
      )
    );
  }

  @Test
  void checkoutAndWebhook() throws Exception {
    seed("pay");
    var env = new MockEnvironment()
      .withProperty("STRIPE_SECRET_KEY", "sk_test")
      .withProperty("STRIPE_WEBHOOK_SECRET", "whsec_test")
      .withProperty("STRIPE_STARTER_PRICE", "price_a")
      .withProperty("STRIPE_PRO_PRICE", "price_b")
      .withProperty("PUBLIC_URL", "https://example.org");
    var builder = RestClient.builder();
    var server = MockRestServiceServer.bindTo(builder).build();
    var billing = new Billing(env, access, json, db, builder);
    var type = MediaType.APPLICATION_JSON;
    server
      .expect(requestTo("https://api.stripe.com/v1/customers"))
      .andRespond(withSuccess("{\"id\":\"cus_1\"}", type));
    server
      .expect(requestTo("https://api.stripe.com/v1/prices/price_a"))
      .andRespond(
        withSuccess(
          "{\"active\":true,\"currency\":\"usd\",\"unit_amount\":4900,\"recurring\":{\"interval\":\"month\",\"interval_count\":1}}",
          type
        )
      );
    server
      .expect(requestTo("https://api.stripe.com/v1/checkout/sessions"))
      .andRespond(
        withSuccess("{\"url\":\"https://checkout.stripe.com/test\"}", type)
      );
    server
      .expect(
        requestTo(
          "https://api.stripe.com/v1/subscriptions?customer=cus_1&status=all&limit=100"
        )
      )
      .andRespond(
        withSuccess(
          """
          {"data":[{"id":"sub_a","metadata":{"org":"pay"},"status":"active","current_period_end":3100000000,"items":{"data":[{"price":{"id":"price_a"}}]}}]}
          """,
          type
        )
      );
    java.security.Principal p = () -> "pay@example.org";
    assertEquals(
      "https://checkout.stripe.com/test",
      billing.checkout(p, new Billing.Purchase("STARTER")).get("url")
    );
    assertFalse(access.who(p).active());
    var mac = javax.crypto.Mac.getInstance("HmacSHA256");
    mac.init(
      new javax.crypto.spec.SecretKeySpec("whsec_test".getBytes(), "HmacSHA256")
    );
    String event =
      "{\"type\":\"customer.subscription.updated\",\"data\":{\"object\":{\"customer\":\"cus_1\"}}}";
    long ts = Access.now();
    billing.webhook(
      "t=" +
        ts +
        ",v1=" +
        HexFormat.of().formatHex(mac.doFinal((ts + "." + event).getBytes())),
      event
    );
    assertEquals("STARTER", access.active(p).tier());
    server.verify();
  }
}
