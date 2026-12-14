package me.terradecile;

import org.springframework.context.annotation.*;
import org.springframework.core.env.Environment;
import org.springframework.session.data.redis.config.annotation.web.http.EnableRedisHttpSession;
import org.springframework.session.web.http.DefaultCookieSerializer;

@Configuration
@Profile("cluster")
@EnableRedisHttpSession(
  redisNamespace = "terradecile:v1",
  maxInactiveIntervalInSeconds = 1800
)
class Cluster {

  @Bean
  DefaultCookieSerializer sessionCookies(Environment env) {
    var cookies = new DefaultCookieSerializer();
    cookies.setCookieName("JSESSIONID");
    cookies.setUseSecureCookie(env.matchesProfiles("prod"));
    cookies.setSameSite("Lax");
    return cookies;
  }
}
