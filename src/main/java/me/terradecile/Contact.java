package me.terradecile;

import static org.springframework.http.HttpStatus.*;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.core.env.Environment;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

@org.springframework.context.annotation.Profile("!cluster | auth")
@RestController
@RequestMapping("/api")
class Contact {

  final JdbcTemplate db;
  final RestClient sms;

  Contact(Environment env, JdbcTemplate db, RestClient.Builder builder) {
    this.db = db;
    String account = env.getProperty("TWILIO_ACCOUNT_SID", ""),
      token = env.getProperty("TWILIO_AUTH_TOKEN", ""),
      service = env.getProperty("TWILIO_VERIFY_SID", "");
    sms =
      account.startsWith("AC") &&
      service.matches("VA[a-zA-Z0-9]+") &&
      !token.isBlank()
        ? builder
            .baseUrl("https://verify.twilio.com/v2/Services/" + service)
            .defaultHeaders(h -> h.setBasicAuth(account, token))
            .build()
        : null;
  }

  record Phone(
    @NotNull @Pattern(regexp = "[+][1-9][0-9]{7,14}") String phone
  ) {}

  @PostMapping("/sms")
  void send(@Valid @RequestBody Phone number) {
    verify(number.phone, null);
  }

  void verify(String number, String code) {
    if (sms == null) throw new ResponseStatusException(SERVICE_UNAVAILABLE);
    var body = new LinkedMultiValueMap<String, String>();
    body.add("To", number);
    if (code == null) body.add("Channel", "sms");
    else body.add("Code", code);
    JsonNode result;
    try {
      result = sms
        .post()
        .uri(code == null ? "/Verifications" : "/VerificationCheck")
        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
        .body(body)
        .retrieve()
        .body(JsonNode.class);
    } catch (org.springframework.web.client.HttpClientErrorException e) {
      throw new ResponseStatusException(BAD_REQUEST);
    }
    if (
      code != null && !"approved".equals(result.path("status").asText())
    ) throw new ResponseStatusException(BAD_REQUEST);
  }

  record Feedback(
    @NotNull
    @Pattern(regexp = "Suggestion|Issue|Question|Experience")
    String category,
    @Min(1) @Max(5) int score,
    @NotBlank @Size(min = 10, max = 1500) String message,
    @Email @Size(max = 100) String email
  ) {}

  @PostMapping("/feedback")
  @ResponseStatus(CREATED)
  void feedback(@RequestBody @Valid Feedback f) {
    if (f.message.strip().length() < 10) throw new ResponseStatusException(
      BAD_REQUEST
    );
    db.update(
      "insert into feedback(category,score,message,reply_email) values(?,?,?,?)",
      f.category,
      f.score,
      f.message.strip(),
      f.email
    );
  }
}
