package me.terradecile;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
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
    "spring.datasource.url=jdbc:h2:mem:test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE",
    "TERRA_AI_KEY=",
  }
)
@AutoConfigureMockMvc
class WorkspaceTest {

  @Autowired
  MockMvc web;

  @Autowired
  JdbcTemplate db;

  @Autowired
  ObjectMapper json;

  MockHttpSession session;
  String token;

  @BeforeEach
  void load() throws Exception {
    session = new MockHttpSession();
    token = json
      .readTree(
        web
          .perform(get("/api/session").session(session))
          .andReturn()
          .getResponse()
          .getContentAsString()
      )
      .get("token")
      .asText();
    String email = java.util.UUID.randomUUID() + "@example.org";
    web
      .perform(
        body(
          post("/api/register"),
          "{\"name\":\"Planner\",\"email\":\"" +
            email +
            "\",\"password\":\"test-only-abc123\"}"
        )
      )
      .andExpect(status().isOk());
    web
      .perform(
        post("/api/login")
          .session(session)
          .header("X-CSRF-TOKEN", token)
          .param("username", email)
          .param("password", "test-only-abc123")
      )
      .andExpect(status().isNoContent());
    var r = web
      .perform(get("/api/workspace").session(session))
      .andExpect(status().isOk())
      .andReturn();
    var result = json.readTree(r.getResponse().getContentAsByteArray());
    token = result.get("token").asText();
    assertEquals(50, result.get("territories").size());
    assertEquals(600, result.get("customers").size());
    assertEquals(1200, result.get("sales").size());
  }

  MockHttpServletRequestBuilder body(
    MockHttpServletRequestBuilder req,
    String value
  ) {
    return req
      .session(session)
      .header("X-CSRF-TOKEN", token)
      .contentType("application/json")
      .content(value);
  }

  @Test
  void csrf() throws Exception {
    web.perform(post("/api/calls")).andExpect(status().isForbidden());
  }

  @Test
  void assistantOnlyProposes() throws Exception {
    int before = count();
    web
      .perform(
        body(post("/api/assistant"), "{\"message\":\"Plan priority calls\"}")
      )
      .andExpect(jsonPath("$.intent").value("PLAN"));
    assertEquals(before, count());
  }

  int count() {
    return db.queryForObject(
      "select count(*) from accounts where planned",
      Integer.class
    );
  }

  @Test
  void atomicPlan() throws Exception {
    int before = count();
    web
      .perform(body(post("/api/calls"), "{\"ids\":[1,10000],\"planned\":true}"))
      .andExpect(status().isNotFound());
    assertEquals(before, count());
    web
      .perform(body(post("/api/calls"), "{\"ids\":[1,2],\"planned\":true}"))
      .andExpect(status().isOk());
    assertEquals(before + 2, count());
  }

  @Test
  void alignment() throws Exception {
    String url = "/api/territories/N1R4D1T01";
    String update =
      "{\"rep\":\"Naiyar Hasnain\",\"brand\":\"Test\",\"zip\":\"35203\",\"revision\":0}";
    web
      .perform(body(put(url), update.replace("35203", "99501")))
      .andExpect(status().isConflict());
    web.perform(body(put(url), update)).andExpect(status().isOk());
    web.perform(body(put(url), update)).andExpect(status().isConflict());
    assertEquals(
      1,
      db.queryForObject(
        "select count(*) from audit where detail like '%Naiyar Hasnain%'",
        Integer.class
      )
    );
  }
}
