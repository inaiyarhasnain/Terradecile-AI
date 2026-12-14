package me.terradecile;

import static org.springframework.http.HttpStatus.*;

import java.security.Principal;
import java.time.Instant;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
class Access {

  final JdbcTemplate db;

  private final boolean distributed;

  Access(JdbcTemplate db, org.springframework.core.env.Environment env) {
    distributed = env.matchesProfiles("cluster");
    this.db = db;
  }

  static long now() {
    return Instant.now().getEpochSecond();
  }

  record Identity(
    String email,
    String name,
    String role,
    String org,
    String scope,
    String tier,
    long until,
    boolean sample
  ) {
    boolean active() {
      return until > now();
    }

    int seats() {
      return tier.equals("STARTER") ? 5 : 25;
    }
  }

  Identity who(Principal principal) {
    if (principal == null) throw new ResponseStatusException(UNAUTHORIZED);
    return db
      .query(
        "select * from members m join orgs o on m.org=o.id where email=? and enabled=true",
        (r, i) -> {
          if (
            principal instanceof
              org.springframework.security.core.Authentication auth &&
            auth.getPrincipal() instanceof TerraDecile.Member member &&
            member.version != r.getInt("auth_version")
          ) throw new ResponseStatusException(UNAUTHORIZED);
          boolean paid = r.getLong("paid_until") > now();
          return new Identity(
            r.getString("email"),
            r.getString("display_name"),
            r.getString("access_role"),
            r.getString("org"),
            r.getString("scope_id"),
            paid ? r.getString("tier") : "TRIAL",
            r.getLong(paid ? "paid_until" : "trial_until"),
            r.getBoolean("sample")
          );
        },
        principal.getName()
      )
      .stream()
      .findFirst()
      .orElseThrow(() -> new ResponseStatusException(UNAUTHORIZED));
  }

  Identity active(Principal p) {
    Identity u = who(p);
    if (!u.active()) throw new ResponseStatusException(PAYMENT_REQUIRED);
    return u;
  }

  void emit(String org, String kind) {
    String id = java.util.UUID.randomUUID().toString();
    if (distributed) db.update(
      "insert into event_outbox(id,org,kind) values(?,?,?)",
      id,
      org,
      kind
    );
    else db.update(
      "insert into notifications(id,org,kind) values(?,?,?)",
      id,
      org,
      kind
    );
  }

  void log(Identity u, String detail) {
    db.update(
      "insert into audit(org,actor,detail) values(?,?,?)",
      u.org,
      u.email,
      detail
    );
  }
}
