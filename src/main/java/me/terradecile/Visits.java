package me.terradecile;

import static org.springframework.http.HttpStatus.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@org.springframework.context.annotation.Profile("!cluster | doctor")
@RestController
@RequestMapping("/api")
class Visits {

  final JdbcTemplate db;
  final Access access;

  Visits(JdbcTemplate db, Access access) {
    this.db = db;
    this.access = access;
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
    access.emit(
      u.org(),
      v.planned ? "doctor.visit.requested" : "doctor.visit.closed"
    );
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
    access.emit(u.org(), "doctor.visit.responded");
    access.log(u, "Visit #" + u.scope() + " " + reply.response);
  }
}
