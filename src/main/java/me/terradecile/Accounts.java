package me.terradecile;

import static me.terradecile.Access.now;
import static org.springframework.http.HttpStatus.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class Accounts {

  final org.springframework.transaction.support.TransactionTemplate tx;
  final Contact contact;
  final SignIn sign;
  final Verification verify;
  final JdbcTemplate db;
  final Access access;
  final BCryptPasswordEncoder encoder;
  final Billing billing;

  Accounts(
    JdbcTemplate db,
    Access access,
    BCryptPasswordEncoder encoder,
    Billing billing,
    Verification verification,
    SignIn sign,
    Contact contact,
    org.springframework.transaction.PlatformTransactionManager transactions
  ) {
    this.tx = new org.springframework.transaction.support.TransactionTemplate(
      transactions
    );
    this.verify = verification;
    this.sign = sign;
    this.contact = contact;
    this.db = db;
    this.access = access;
    this.encoder = encoder;
    this.billing = billing;
  }

  @GetMapping("/session")
  Map<String, Object> session(
    CsrfToken token,
    Principal p,
    jakarta.servlet.http.HttpServletRequest request
  ) {
    var result = new HashMap<String, Object>();
    result.put(
      "providers",
      sign.providers
        .stream()
        .map(x -> x.getRegistrationId())
        .toList()
    );
    result.put(
      "phoneMode",
      contact.sms != null ? "sms" : sign.prod ? "disabled" : "local"
    );
    var pending = SignIn.pending(request.getSession());
    if (pending != null) result.put(
      "pending",
      Map.of(
        "email",
        pending.email(),
        "provider",
        pending.provider(),
        "name",
        pending.name()
      )
    );
    result.put("verification", verify.mail != null);
    result.put("token", token.getToken());
    result.put("billing", billing.ready());
    if (p != null) {
      Access.Identity u;
      try {
        u = access.who(p);
      } catch (ResponseStatusException ex) {
        request.getSession().invalidate();
        throw ex;
      }
      result.put(
        "profile",
        db.queryForMap(
          "select organization,job_title,phone from members where email=?",
          u.email()
        )
      );
      result.put(
        "user",
        Map.of(
          "name",
          u.name(),
          "email",
          u.email(),
          "role",
          u.role(),
          "tier",
          u.tier(),
          "until",
          u.until(),
          "active",
          u.active(),
          "seats",
          u.seats()
        )
      );
    }
    return result;
  }

  record Signup(
    @NotBlank @Email @Size(max = 100) String email,
    @NotBlank @Size(min = 12, max = 72) String password,
    @NotBlank @Size(min = 2, max = 60) String name,
    @Size(max = 100) String code,
    @Size(max = 32) String verification,
    @Size(max = 100) String organization,
    @Size(max = 80) String jobTitle,
    @Pattern(regexp = "[+][1-9][0-9]{7,14}") String phone,
    @Pattern(regexp = "[0-9]{4,10}") String smsCode,
    @Pattern(regexp = "ADMIN|MANAGER|REP|DOCTOR") String designation,
    boolean social
  ) {}

  void lock(String org) {
    db.queryForObject(
      "select id from orgs where id=? for update",
      String.class,
      org
    );
  }

  int seats(String org) {
    return db.queryForObject(
      "select count(*) from members where org=? and enabled=true",
      Integer.class,
      org
    );
  }

  @PostMapping("/register")
  void register(
    @Valid @RequestBody Signup s,
    @RequestParam(defaultValue = "false") boolean start,
    jakarta.servlet.http.HttpServletRequest request,
    jakarta.servlet.http.HttpServletResponse response
  ) {
    if (
      start && request.getUserPrincipal() != null
    ) throw new ResponseStatusException(CONFLICT);
    var session = request.getSession();
    tx.executeWithoutResult(status -> create(s, session));
    // Establish identity only after the new membership has committed.
    if (start) sign.startNewAccount(
      s.email.toLowerCase(Locale.ROOT),
      request,
      response
    );
  }

  private void create(Signup s, jakarta.servlet.http.HttpSession session) {
    if (
      s.password.getBytes(StandardCharsets.UTF_8).length > 72 ||
      s.name.trim().length() < 2
    ) throw new ResponseStatusException(BAD_REQUEST);
    String email = s.email.toLowerCase(Locale.ROOT),
      role = "ADMIN",
      scope = null,
      org = UUID.randomUUID().toString();
    boolean invited = s.code != null && !s.code.isBlank();
    if (
      s.designation != null && invited == s.designation.equals("ADMIN")
    ) throw new ResponseStatusException(BAD_REQUEST);
    var pending = SignIn.pending(session);
    if (
      s.social && (pending == null || !email.equals(pending.email()))
    ) throw new ResponseStatusException(BAD_REQUEST);
    if (s.phone != null && (contact.sms != null || sign.prod)) {
      if (s.smsCode == null) throw new ResponseStatusException(BAD_REQUEST);
      contact.verify(s.phone, s.smsCode);
    }
    if (!s.social && verify.mail != null) verify.consume(
      email,
      "register",
      s.verification
    );
    if (!invited) {
      db.update(
        "insert into orgs(id,trial_until) values(?,?)",
        org,
        now() + 14 * 86400
      );
      db.update("insert into areas select ?,t.* from sample_areas t", org);
      db.update(
        "insert into accounts select ?,t.*,'PENDING' from sample_accounts t",
        org
      );
      db.update("insert into revenue select ?,t.* from sample_sales t", org);
    } else {
      var invites = db.queryForList(
        "select * from invitations where email=? and digest=? and expires>? for update",
        email,
        Verification.digest(s.code),
        now()
      );
      if (invites.isEmpty()) throw new ResponseStatusException(BAD_REQUEST);
      var inv = invites.getFirst();
      org = (String) inv.get("org");
      role = (String) inv.get("access_role");
      if (
        s.designation != null && !s.designation.equals(role)
      ) throw new ResponseStatusException(BAD_REQUEST);
      scope = (String) inv.get("scope_id");
      lock(org);
      var o = db.queryForMap("select * from orgs where id=?", org);
      boolean paid = (long) o.get("paid_until") > now();
      if (
        (!paid && (long) o.get("trial_until") <= now()) ||
        seats(org) >= (paid && "STARTER".equals(o.get("tier")) ? 5 : 25)
      ) throw new ResponseStatusException(CONFLICT);
      db.update("delete from invitations where email=?", email);
    }
    db.update(
      "insert into members(email,display_name,password_hash,access_role,org,scope_id) values(?,?,?,?,?,?)",
      email,
      s.name.trim(),
      encoder.encode(s.password),
      role,
      org,
      scope
    );
    db.update(
      "update members set organization=?,job_title=?,phone=?,phone_verified=? where email=?",
      s.organization,
      s.jobTitle,
      s.phone,
      s.phone != null && contact.sms != null,
      email
    );
    if (s.social) {
      db.update(
        "insert into providers values(?,?,?)",
        pending.provider(),
        pending.subject(),
        email
      );
      session.removeAttribute(SignIn.PENDING);
    }
  }

  @PostMapping("/connect")
  void connect(Principal p, jakarta.servlet.http.HttpSession session) {
    var u = access.who(p);
    var pending = SignIn.pending(session);
    if (
      pending == null || !u.email().equals(pending.email())
    ) throw new ResponseStatusException(BAD_REQUEST);
    db.update(
      "insert into providers values(?,?,?)",
      pending.provider(),
      pending.subject(),
      u.email()
    );
    session.removeAttribute(SignIn.PENDING);
  }

  @ExceptionHandler(org.springframework.dao.DuplicateKeyException.class)
  @ResponseStatus(CONFLICT)
  void conflict() {}

  record Invitation(
    @NotBlank @Email @Size(max = 100) String email,
    @NotNull @Pattern(regexp = "REP|DOCTOR|MANAGER") String role,
    @Size(max = 20) String scope
  ) {}

  @PostMapping("/team/invite")
  @Transactional
  Map<String, String> invite(@RequestBody @Valid Invitation i, Principal p) {
    var u = access.active(p);
    String email = i.email.toLowerCase(Locale.ROOT);
    if (
      seats(u.org()) >= u.seats() ||
      db.queryForObject(
        "select count(*) from members where email=?",
        Integer.class,
        email
      ) > 0
    ) throw new ResponseStatusException(CONFLICT);
    if (
      i.role.equals("REP") &&
      db.queryForObject(
        "select count(*) from areas where org=? and id=?",
        Integer.class,
        u.org(),
        i.scope
      ) != 1
    ) throw new ResponseStatusException(BAD_REQUEST);
    if (
      i.role.equals("DOCTOR") &&
      db.queryForObject(
        "select count(*) from accounts where org=? and cast(id as varchar)=? and kind='HCP'",
        Integer.class,
        u.org(),
        i.scope
      ) != 1
    ) throw new ResponseStatusException(BAD_REQUEST);
    String code = UUID.randomUUID().toString();
    db.update(
      "delete from invitations where (org=? or expires<?) and email=?",
      u.org(),
      now(),
      email
    );
    db.update(
      "insert into invitations values(?,?,?,?,?,?)",
      Verification.digest(code),
      u.org(),
      email,
      i.role,
      i.role.equals("MANAGER") ? null : i.scope,
      now() + 172800
    );
    access.log(u, "Invited " + email + " as " + i.role);
    return Map.of("code", code);
  }

  @GetMapping("/team/assignments")
  Object assignments(Principal p, @RequestParam String role) {
    String org = access.active(p).org();
    return switch (role) {
      case "REP" -> db.queryForList(
        "select id,name from areas where org=? order by name",
        org
      );
      case "DOCTOR" -> db.queryForList(
        "select id,name from accounts where org=? and kind='HCP' order by name,id",
        org
      );
      default -> throw new ResponseStatusException(BAD_REQUEST);
    };
  }

  @GetMapping("/team/list")
  Object list(Principal p) {
    return db.queryForList(
      "select email,display_name,access_role,scope_id,enabled from members where org=? order by email",
      access.active(p).org()
    );
  }

  record Revoke(@NotBlank @Email String email) {}

  @PostMapping("/team/revoke")
  @Transactional
  void revoke(@Valid @RequestBody Revoke r, Principal p) {
    var u = access.active(p);
    if (
      db.update(
        "update members set enabled=false where org=? and email=? and access_role<>'ADMIN'",
        u.org(),
        r.email
      ) != 1
    ) throw new ResponseStatusException(NOT_FOUND);
    access.log(u, "Disabled " + r.email);
  }

  @GetMapping("/field/visits")
  Object field(Principal p) {
    var u = access.active(p);
    return db.queryForList(
      "select a.id,a.name,a.kind,a.zip,a.planned,a.response,t.name as territory,t.brand from accounts a join areas t on a.org=t.org and (a.direct=t.id or (a.direct is null and a.zip=t.zip)) where a.org=? and t.id=? order by a.planned desc,a.name",
      u.org(),
      u.scope()
    );
  }

  record Visit(@Min(1) int id, boolean planned) {}

  @PostMapping("/field/visits")
  @Transactional
  void plan(@Valid @RequestBody Visit v, Principal p) {
    var u = access.active(p);
    if (
      db.update(
        "update accounts set planned=?,response='PENDING' where org=? and id=? and (direct=? or (direct is null and zip=(select zip from areas where org=? and id=?)))",
        v.planned,
        u.org(),
        v.id,
        u.scope(),
        u.org(),
        u.scope()
      ) != 1
    ) throw new ResponseStatusException(NOT_FOUND);
    access.log(u, (v.planned ? "Requested" : "Closed") + " visit #" + v.id);
  }

  @GetMapping("/doctor/visits")
  Object doctor(Principal p) {
    var u = access.active(p);
    return db.queryForList(
      "select a.name,a.planned,a.response,t.name as territory,t.rep,t.brand from accounts a left join areas t on a.org=t.org and (a.direct=t.id or (a.direct is null and a.zip=t.zip)) where a.org=? and a.id=?",
      u.org(),
      Integer.parseInt(u.scope())
    );
  }

  record Reply(
    @NotNull @Pattern(regexp = "ACCEPTED|DECLINED") String response
  ) {}

  @PostMapping("/doctor/visits")
  @Transactional
  void respond(@Valid @RequestBody Reply reply, Principal p) {
    var u = access.active(p);
    if (
      db.update(
        "update accounts set response=? where org=? and id=? and planned=true",
        reply.response,
        u.org(),
        Integer.parseInt(u.scope())
      ) != 1
    ) throw new ResponseStatusException(CONFLICT);
    access.log(u, "Visit #" + u.scope() + " " + reply.response);
  }
}
