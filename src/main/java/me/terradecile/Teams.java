package me.terradecile;

import static me.terradecile.Access.now;
import static org.springframework.http.HttpStatus.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@org.springframework.context.annotation.Profile("!cluster | users")
@RestController
@RequestMapping("/api")
class Teams {

  final JdbcTemplate db;
  final Access access;

  Teams(JdbcTemplate db, Access access) {
    this.db = db;
    this.access = access;
  }

  int seats(String org) {
    return db.queryForObject(
      "select count(*) from members where org=? and enabled=true",
      Integer.class,
      org
    );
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
}
