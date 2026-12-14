package me.terradecile;


import java.security.Principal;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@org.springframework.context.annotation.Profile("!cluster | sales")
@RestController
@RequestMapping("/api")
class Sales {

  final JdbcTemplate db;
  final Access access;

  Sales(JdbcTemplate db, Access access) {
    this.db = db;
    this.access = access;
  }

  record Sale(
    String territory_id,
    String period,
    int retail,
    int institutional,
    int nrx,
    int refills
  ) {}

  @GetMapping("/sales")
  List<Sale> sales(Principal principal) {
    return rows(db, access.active(principal).org());
  }

  static List<Sale> rows(JdbcTemplate db, String org) {
    return db.query(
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
    );
  }
}
