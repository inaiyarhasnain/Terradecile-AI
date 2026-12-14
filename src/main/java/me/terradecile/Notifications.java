package me.terradecile;

import java.security.Principal;
import java.util.*;
import java.util.concurrent.TimeUnit;
import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.scheduling.annotation.*;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.backoff.FixedBackOff;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("!cluster | notifications")
class Notifications {

  private final JdbcTemplate db;
  private final Access access;

  Notifications(JdbcTemplate db, Access access) {
    this.db = db;
    this.access = access;
  }

  @GetMapping("/api/notifications")
  Object feed(Principal p) {
    return db.queryForList(
      "select id,kind,created_at from notifications where org=? order by created_at desc,id limit 30",
      access.active(p).org()
    );
  }
}

@Configuration
@Profile("cluster & notifications")
@EnableScheduling
class DeliveryPolicy {

  @Bean
  DefaultErrorHandler deliveryErrors() {
    return new DefaultErrorHandler(
      new FixedBackOff(3000, FixedBackOff.UNLIMITED_ATTEMPTS)
    );
  }
}

@Component
@Profile("cluster & notifications")
class EventDelivery {

  static final String TOPIC = "terradecile.operations.v1";
  private final JdbcTemplate db;
  private final KafkaTemplate<String, String> kafka;

  EventDelivery(JdbcTemplate db, KafkaTemplate<String, String> kafka) {
    this.db = db;
    this.kafka = kafka;
  }

  // Retain each outbox row until the broker acknowledges the publish.
  @Scheduled(fixedDelayString = "${OUTBOX_POLL_MS:1000}")
  @Transactional(rollbackFor = Exception.class)
  public void publish() throws Exception {
    for (var row : db.queryForList(
      "select id,org,kind from event_outbox order by created_at,id limit 25 for update skip locked"
    )) {
      var key = row.get("org").toString();
      String message = row.get("id") + "|" + key + "|" + row.get("kind");
      kafka.send(TOPIC, key, message).get(12, TimeUnit.SECONDS);
      db.update("delete from event_outbox where id=?", row.get("id"));
    }
  }

  @KafkaListener(topics = TOPIC, groupId = "terradecile.notifications.v1")
  public void receive(String value) {
    var parts = value.split("[|]", -1);
    if (
      parts.length != 3 || !parts[2].matches("[a-z.]{1,64}")
    ) throw new IllegalStateException("Invalid event envelope");
    var id = UUID.fromString(parts[0]).toString();
    var org = UUID.fromString(parts[1]).toString();
    db.update(
      "insert into notifications(id,org,kind) values(?,?,?) on conflict (id) do nothing",
      id,
      org,
      parts[2]
    );
  }
}
