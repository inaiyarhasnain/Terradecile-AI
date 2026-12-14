package me.terradecile;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class Workspace {

  private final JdbcTemplate db;
  private final Assistant assistant;

  final Access access;

  Workspace(JdbcTemplate db, Assistant assistant, Access access) {
    this.access = access;
    this.db = db;
    this.assistant = assistant;
  }

  record Sale(
    String territory_id,
    String period,
    int retail,
    int institutional,
    int nrx,
    int refills
  ) {}

  @GetMapping("/workspace")
  @Transactional(
    readOnly = true,
    isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ
  )
  Map<String, Object> workspace(CsrfToken csrf, Principal user) {
    var u = access.active(user);
    String org = u.org();
    return Map.of(
      "demo",
      u.sample(),
      "token",
      csrf.getToken(),
      "ai",
      assistant.enabled(),
      "territories",
      db.queryForList(
        "select id,name,region,division,rep,brand,zip,goal,revision,effective from areas where org=? order by name",
        org
      ),
      "customers",
      db.queryForList(
        """
        select c.id,c.name,c.kind,c.zip,c.direct,c.potential,c.planned,c.response,coalesce(c.direct,t.id) as territory_id,11-ntile(10) over(order by potential desc,c.id) as decile
        from accounts c left join areas t on c.org=t.org and c.zip=t.zip where c.org=? order by potential desc,c.id
        """,
        org
      ),
      "sales",
      db.query(
        "select territory_id,period,retail,institutional,nrx,refills from revenue where org=? order by period,territory_id",
        (r, i) ->
          new Sale(
            r.getString(1),
            r.getString(2),
            r.getInt(3),
            r.getInt(4),
            r.getInt(5),
            r.getInt(6)
          ),
        org
      ),
      "history",
      db.queryForList(
        "select id,happened,actor,detail from audit where org=? order by id desc limit 100",
        org
      )
    );
  }

  private void log(Principal p, String detail) {
    access.log(access.active(p), detail);
  }

  record Alignment(
    @Pattern(regexp = "[\\p{L}][\\p{L} .'-]{1,79}") @NotBlank String rep,
    @NotBlank @Pattern(regexp = "[A-Za-z][A-Za-z0-9 .-]{1,59}") String brand,
    @NotNull @Pattern(regexp = "[0-9]{5}") String zip,
    @Min(0) int revision
  ) {}

  @PutMapping("/territories/{id}")
  @Transactional
  void change(
    @PathVariable String id,
    @Valid @RequestBody Alignment a,
    Principal p
  ) {
    var rows = db.queryForList(
      "select * from areas where org=? and id=? for update",
      access.active(p).org(),
      id
    );
    if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    var old = rows.getFirst();
    if (
      db.update(
        "update areas set rep=?,brand=?,zip=?,revision=revision+1,effective=current_date where org=? and id=? and revision=?",
        a.rep.trim(),
        a.brand.trim(),
        a.zip,
        access.active(p).org(),
        id,
        a.revision
      ) != 1
    ) throw new ResponseStatusException(HttpStatus.CONFLICT);
    log(
      p,
      old.get("name") +
        " • " +
        old.get("rep") +
        " / " +
        old.get("brand") +
        " / " +
        old.get("zip") +
        " → " +
        a.rep.trim() +
        " / " +
        a.brand.trim() +
        " / " +
        a.zip
    );
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  @ResponseStatus(HttpStatus.CONFLICT)
  void conflict() {}

  record Routing(@Pattern(regexp = "[A-Za-z0-9]{1,20}") String direct) {}

  @PutMapping("/customers/{id}")
  @Transactional
  void route(
    @PathVariable int id,
    @Valid @RequestBody Routing route,
    Principal p
  ) {
    if (
      db.update(
        "update accounts set direct=? where org=? and id=?",
        route.direct,
        access.active(p).org(),
        id
      ) != 1
    ) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    log(
      p,
      "Account #" +
        id +
        " assigned by " +
        (route.direct == null ? "ZIP" : "override to " + route.direct)
    );
  }

  record Plan(
    @NotEmpty @Size(max = 100) Set<@Positive @NotNull Integer> ids,
    boolean planned
  ) {}

  @PostMapping("/calls")
  @Transactional
  void calls(@Valid @RequestBody Plan plan, Principal p) {
    for (int id : new TreeSet<>(plan.ids))
      if (
        db.update(
          "update accounts set planned=?,response='PENDING' where org=? and id=?",
          plan.planned,
          access.active(p).org(),
          id
        ) != 1
      ) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    log(
      p,
      (plan.planned ? "Planned calls for " : "Removed calls for ") + plan.ids
    );
  }

  record Question(@NotBlank @Size(max = 500) String message) {}

  @PostMapping("/assistant")
  Map<String, String> ask(@Valid @RequestBody Question q, Principal p) {
    access.active(p);
    return Map.of("intent", assistant.classify(q.message));
  }
}
