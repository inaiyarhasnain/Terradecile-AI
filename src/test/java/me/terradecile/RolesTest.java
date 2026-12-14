package me.terradecile;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.*;

@SpringBootTest(
  properties = {
    "spring.datasource.url=jdbc:h2:mem:roles;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE",
    "TERRA_AI_KEY=",
    "STRIPE_SECRET_KEY=",
  }
)
@AutoConfigureMockMvc
class RolesTest {

  @Autowired
  MockMvc web;

  @Autowired
  ObjectMapper json;

  @Autowired
  JdbcTemplate db;

  class Browser {

    MockHttpSession session = new MockHttpSession();
    String token, email;

    Browser(String email) throws Exception {
      this.email = email;
      refresh();
    }

    void refresh() throws Exception {
      token = read("/session").get("token").asText();
    }

    JsonNode read(String path) throws Exception {
      return json.readTree(
        web
          .perform(get("/api" + path).session(session))
          .andExpect(status().isOk())
          .andReturn()
          .getResponse()
          .getContentAsByteArray()
      );
    }

    JsonNode send(String path, Object data, int expected) throws Exception {
      var res = web
        .perform(
          post("/api" + path)
            .session(session)
            .header("X-CSRF-TOKEN", token)
            .contentType("application/json")
            .content(json.writeValueAsBytes(data))
        )
        .andExpect(status().is(expected))
        .andReturn();
      return json.readTree(res.getResponse().getContentAsByteArray());
    }

    void join(String code) throws Exception {
      send(
        "/register",
        Map.of(
          "email",
          email,
          "name",
          "Test Person",
          "password",
          "abc-123456789",
          "code",
          code
        ),
        200
      );
      web
        .perform(
          post("/api/login")
            .session(session)
            .header("X-CSRF-TOKEN", token)
            .param("username", email)
            .param("password", "abc-123456789")
        )
        .andExpect(status().isNoContent());
      refresh();
    }

    Browser invite(String role, String scope) throws Exception {
      Browser b = new Browser(role.toLowerCase() + "@example.org");
      var code = send(
        "/team/invite",
        Map.of("email", b.email, "role", role, "scope", scope),
        200
      )
        .get("code")
        .asText();
      if (role.equals("DOCTOR")) {
        for (var wrong : List.of("ADMIN", "MANAGER", "REP")) {
          b.send(
            "/register",
            Map.of(
              "email",
              b.email,
              "password",
              "abc-123456789",
              "name",
              "Test Person",
              "code",
              code,
              "designation",
              wrong
            ),
            400
          );
        }
        b.send(
          "/register",
          Map.of(
            "email",
            b.email,
            "password",
            "abc-123456789",
            "name",
            "Test Person",
            "designation",
            "DOCTOR"
          ),
          400
        );
      }
      b.join(code);
      assertEquals(role, b.read("/session").at("/user/role").asText());
      return b;
    }
  }

  @Test
  void teamBoundaries() throws Exception {
    var admin = new Browser("admin@example.org");
    web.perform(get("/api/workspace")).andExpect(status().isUnauthorized());
    admin.send(
      "/register",
      Map.of("email", admin.email, "password", "short", "name", "Alice"),
      400
    );
    admin.join("");
    var manager = admin.invite("MANAGER", "");
    var doctor = admin.invite("DOCTOR", "2");
    var rep = admin.invite("REP", "N1R4D1T01");
    var other = new Browser("other@example.org");
    other.join("");
    for (var member : List.of(admin, manager, rep, doctor)) {
      var expected = member.read("/session").at("/user/role").asText();
      var check = new Browser(member.email);
      for (String selected : List.of(
        expected.equals("ADMIN") ? "REP" : "ADMIN",
        expected
      )) {
        web
          .perform(
            post("/api/login")
              .session(check.session)
              .header("X-CSRF-TOKEN", check.token)
              .param("username", member.email)
              .param("password", "abc-123456789")
              .param("designation", selected)
          )
          .andExpect(status().is(selected.equals(expected) ? 204 : 401));
        if (!selected.equals(expected)) assertFalse(
          check.read("/session").has("user")
        );
        else assertEquals(
          expected,
          check.read("/session").at("/user/role").asText()
        );
      }
    }
    manager.send("/billing/checkout", Map.of("plan", "PRO"), 403);
    admin.send("/billing/checkout", Map.of("plan", "PRO"), 503);
    manager.send("/team/revoke", Map.of("email", doctor.email), 403);
    assertEquals(1200, manager.read("/sales").size());
    assertEquals(0, manager.read("/workspace?split=true").get("sales").size());
    assertEquals(12, rep.read("/field/visits").size());
    assertEquals(1, doctor.read("/doctor/visits").size());
    for (var b : List.of(doctor, rep))
      web
        .perform(get("/api/workspace").session(b.session))
        .andExpect(status().isForbidden());
    for (var b : List.of(doctor, rep)) {
      for (String route : List.of("notifications", "sales"))
        web
          .perform(get("/api/" + route).session(b.session))
          .andExpect(status().isForbidden());
    }
    rep.send("/field/visits", Map.of("id", 30, "planned", true), 404);
    rep.send("/field/visits", Map.of("id", 2, "planned", true), 200);
    doctor.send("/doctor/visits", Map.of("response", "ACCEPTED"), 200);
    assertEquals(
      "ACCEPTED",
      manager
        .read("/workspace")
        .get("customers")
        .findValuesAsText("response")
        .stream()
        .filter("ACCEPTED"::equals)
        .findFirst()
        .orElseThrow()
    );
    assertFalse(
      other
        .read("/workspace")
        .get("customers")
        .findValuesAsText("response")
        .contains("ACCEPTED")
    );
    assertEquals(1, other.read("/notifications").size());
    assertTrue(
      manager
        .read("/notifications")
        .findValuesAsText("kind")
        .contains("doctor.visit.responded")
    );
    assertEquals(0, other.read("/workspace").get("history").size());
    admin.send("/team/revoke", Map.of("email", doctor.email), 200);
    web
      .perform(get("/api/doctor/visits").session(doctor.session))
      .andExpect(status().isUnauthorized());
    db.update("update orgs set trial_until=0");
    web
      .perform(get("/api/workspace").session(manager.session))
      .andExpect(status().isPaymentRequired());
    assertFalse(admin.read("/session").at("/user/active").asBoolean());
  }

  @Test
  void signatureAndFreshness() throws Exception {
    var mac = javax.crypto.Mac.getInstance("HmacSHA256");
    mac.init(
      new javax.crypto.spec.SecretKeySpec(
        "test".getBytes(StandardCharsets.UTF_8),
        "HmacSHA256"
      )
    );
    String sig =
      "t=1000,v1=" +
      HexFormat.of().formatHex(
        mac.doFinal("1000.{}".getBytes(StandardCharsets.UTF_8))
      );
    assertTrue(Billing.signed("{}", sig, "test", 1010));
    assertFalse(Billing.signed("{}", sig, "test", 1301));
    assertFalse(Billing.signed("{ }", sig, "test", 1000));
  }
}
