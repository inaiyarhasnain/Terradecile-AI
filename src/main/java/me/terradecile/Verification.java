package me.terradecile;

import static org.springframework.http.HttpStatus.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@org.springframework.context.annotation.Profile("!cluster | auth")
@RestController
@RequestMapping("/api")
class Verification {

  final JdbcTemplate db;
  final JavaMailSender mail;
  final String from;
  final BCryptPasswordEncoder encoder;

  Verification(
    JdbcTemplate db,
    ObjectProvider<JavaMailSender> provider,
    Environment env,
    BCryptPasswordEncoder encoder
  ) {
    this.db = db;
    this.encoder = encoder;
    this.mail = env.matchesProfiles("prod") ? provider.getObject() : null;
    from = mail == null ? "" : env.getRequiredProperty("SMTP_FROM");
    if (mail != null && from.isBlank()) throw new IllegalStateException(
      "Configure SMTP_FROM"
    );
  }

  static String digest(String value) {
    try {
      return HexFormat.of().formatHex(
        MessageDigest.getInstance("SHA-256").digest(
          value.getBytes(StandardCharsets.UTF_8)
        )
      );
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  record Address(
    @Email @NotBlank @Size(max = 100) String email,
    @NotNull @Pattern(regexp = "register|reset") String purpose
  ) {}

  @PostMapping("/code")
  @Transactional
  void send(@Valid @RequestBody Address a) {
    if (mail == null) throw new ResponseStatusException(SERVICE_UNAVAILABLE);
    String email = a.email.toLowerCase(Locale.ROOT);
    if (
      db.queryForObject(
        "select count(*) from identity_codes where email=? and purpose=? and expires>?",
        Integer.class,
        email,
        a.purpose,
        Access.now() + 840
      ) > 0
    ) return;
    db.update(
      "delete from identity_codes where email=? and purpose=?",
      email,
      a.purpose
    );
    String code = UUID.randomUUID()
      .toString()
      .replace("-", "")
      .substring(0, 16);
    db.update(
      "insert into identity_codes values(?,?,?,?)",
      email,
      a.purpose,
      digest(code),
      Access.now() + 900
    );
    var note = new SimpleMailMessage();
    note.setTo(email);
    note.setFrom(from);
    note.setSubject("TerraDecile verification");
    note.setText(
      "Use " +
        code +
        " to " +
        (a.purpose.equals("reset")
          ? "reset your password"
          : "verify your email") +
        " in TerraDecile. This code expires in 15 minutes. Never share it. Ignore this email if you did not request it."
    );
    mail.send(note);
  }

  void consume(String email, String purpose, String code) {
    if (
      mail == null ||
      code == null ||
      db.update(
        "delete from identity_codes where email=? and purpose=? and digest=? and expires>?",
        email,
        purpose,
        digest(code),
        Access.now()
      ) != 1
    ) throw new ResponseStatusException(BAD_REQUEST);
  }

  record Recovery(
    @Email @NotBlank @Size(max = 100) String email,
    @NotBlank @Size(min = 12, max = 72) String password,
    @NotBlank @Size(max = 32) String verification
  ) {}

  @PostMapping("/reset")
  @Transactional
  void reset(@Valid @RequestBody Recovery r) {
    if (
      r.password.getBytes(StandardCharsets.UTF_8).length > 72
    ) throw new ResponseStatusException(BAD_REQUEST);
    String email = r.email.toLowerCase(Locale.ROOT);
    consume(email, "reset", r.verification);
    db.update(
      "update members set password_hash=?,auth_version=auth_version+1 where email=?",
      encoder.encode(r.password),
      email
    );
  }
}
