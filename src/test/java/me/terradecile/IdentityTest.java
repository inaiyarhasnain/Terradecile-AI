package me.terradecile;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.client.RestClient;

@SpringBootTest(
  properties = {
    "spring.datasource.url=jdbc:h2:mem:identity;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE",
    "TERRA_AI_KEY=",
    "PUBLIC_URL=http://localhost:3000",
    "GOOGLE_CLIENT_ID=test",
    "GOOGLE_CLIENT_SECRET=test",
    "GITHUB_CLIENT_ID=test",
    "GITHUB_CLIENT_SECRET=test",
    "TWILIO_ACCOUNT_SID=",
  }
)
@AutoConfigureMockMvc
class IdentityTest {

  @Autowired
  MockMvc web;

  @Autowired
  ObjectMapper json;

  @Autowired
  JdbcTemplate db;

  @Autowired
  SignIn sign;

  String token(MockHttpSession session) throws Exception {
    return json
      .readTree(
        web
          .perform(get("/api/session").session(session))
          .andReturn()
          .getResponse()
          .getContentAsByteArray()
      )
      .get("token")
      .asText();
  }

  void send(
    String path,
    MockHttpSession session,
    Object data,
    int expected
  ) throws Exception {
    web
      .perform(
        post("/api/" + path)
          .session(session)
          .header("X-CSRF-TOKEN", token(session))
          .contentType("application/json")
          .content(json.writeValueAsBytes(data))
      )
      .andExpect(status().is(expected));
  }

  @Test
  void phoneAndFeedback() throws Exception {
    var s = new MockHttpSession();
    send(
      "feedback",
      s,
      Map.of("category", "Issue", "score", 0, "message", "Test submission."),
      400
    );
    send(
      "feedback",
      s,
      Map.of("category", "Issue", "score", 3, "message", "Test submission."),
      201
    );
    assertEquals(
      1,
      db.queryForObject("select count(*) from feedback", Integer.class)
    );
    var data = new HashMap<String, Object>(
      Map.of(
        "email",
        "phone@example.org",
        "password",
        "example-password",
        "name",
        "Test Planner",
        "organization",
        "Company",
        "jobTitle",
        "Manager",
        "phone",
        "+12025550111"
      )
    );
    data.put("social", true);
    send("register", s, data, 400);
    data.put("social", false);
    send("register", s, data, 200);
    data.put("email", "other@example.org");
    send("register", s, data, 409);
    for (String id : List.of("+12025550111", "PHONE@example.org")) {
      var login = new MockHttpSession();
      web
        .perform(
          post("/api/login")
            .session(login)
            .header("X-CSRF-TOKEN", token(login))
            .param("username", id)
            .param("password", "example-password")
        )
        .andExpect(status().isNoContent());
      web
        .perform(get("/api/session").session(login))
        .andExpect(jsonPath("$.profile.organization").value("Company"))
        .andExpect(jsonPath("$.user.email").value("phone@example.org"));
    }
  }

  @Test
  void verifySms() {
    var builder = RestClient.builder();
    var server = MockRestServiceServer.bindTo(builder).build();
    var env = new MockEnvironment()
      .withProperty("TWILIO_ACCOUNT_SID", "ACtest")
      .withProperty("TWILIO_VERIFY_SID", "VAtest")
      .withProperty("TWILIO_AUTH_TOKEN", "test");
    var c = new Contact(env, db, builder);
    for (String status : List.of("pending", "approved"))
      server
        .expect(
          requestTo(
            "https://verify.twilio.com/v2/Services/VAtest/VerificationCheck"
          )
        )
        .andRespond(
          withSuccess(
            "{\"status\":\"" + status + "\"}",
            MediaType.APPLICATION_JSON
          )
        );
    assertThrows(
      org.springframework.web.server.ResponseStatusException.class,
      () -> c.verify("+12025550111", "000000")
    );
    c.verify("+12025550111", "123456");
    server.verify();
  }

  @Test
  void providerRoutesAndVerifiedProfile() throws Exception {
    for (String id : List.of("google", "github"))
      web
        .perform(get("/oauth2/authorization/" + id))
        .andExpect(status().is3xxRedirection());
    var request = new MockHttpServletRequest();
    try {
      for (boolean verified : List.of(false, true)) {
        var profile = new DefaultOAuth2User(
          List.of(
            new org.springframework.security.core.authority.SimpleGrantedAuthority(
              "ROLE_USER"
            )
          ),
          Map.of(
            "sub",
            "stable-id",
            "email",
            "trial@example.org",
            "email_verified",
            verified,
            "name",
            "Test Person"
          ),
          "sub"
        );
        var auth = new OAuth2AuthenticationToken(
          profile,
          profile.getAuthorities(),
          "google"
        );
        sign.finish(request, new MockHttpServletResponse(), auth);
        assertEquals(verified, SignIn.pending(request.getSession()) != null);
        if (verified) {
          send(
            "register",
            (MockHttpSession) request.getSession(),
            Map.of(
              "name",
              "Test Person",
              "email",
              "trial@example.org",
              "password",
              "testing-password",
              "social",
              true
            ),
            200
          );
          sign.finish(request, new MockHttpServletResponse(), auth);
          assertEquals(
            "trial@example.org",
            SecurityContextHolder.getContext().getAuthentication().getName()
          );
        }
      }
    } finally {
      SecurityContextHolder.clearContext();
    }
  }

  @Test
  void registrationRotatesSessionAndRejectsDuplicateWithoutSignIn() throws Exception {
    var old = new MockHttpSession();
    var form = Map.of(
      "email",
      "new-admin@example.org",
      "name",
      "Example Admin",
      "password",
      "test-only-password"
    );
    var req = web
      .perform(
        post("/api/register?start=true")
          .session(old)
          .header("X-CSRF-TOKEN", token(old))
          .contentType("application/json")
          .content(json.writeValueAsBytes(form))
      )
      .andExpect(status().isOk())
      .andReturn()
      .getRequest();
    assertTrue(old.isInvalid());
    var signed = (MockHttpSession) req.getSession(false);
    assertNotNull(signed);
    web
      .perform(get("/api/session").session(signed))
      .andExpect(jsonPath("$.user.email").value(form.get("email")));
    web
      .perform(get("/api/team/assignments?role=REP").session(signed))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$[0].rep").doesNotExist())
      .andExpect(jsonPath("$[0].name").exists());
    var other = new MockHttpSession();
    send("register?start=true", other, form, 409);
    web
      .perform(get("/api/workspace").session(other))
      .andExpect(status().isUnauthorized());
  }
}
