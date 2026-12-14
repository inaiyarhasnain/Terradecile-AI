package me.terradecile;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.filter.OncePerRequestFilter;

@SpringBootApplication(
  exclude = org.springframework.boot.autoconfigure.session.SessionAutoConfiguration.class
)
public class TerraDecile {

  public static void main(String[] args) {
    SpringApplication.run(TerraDecile.class, args);
  }

  @Bean
  BCryptPasswordEncoder encoder() {
    return new BCryptPasswordEncoder(12);
  }

  static final class Member extends User {

    final int version;

    Member(java.sql.ResultSet r) throws java.sql.SQLException {
      super(
        r.getString("email"),
        r.getString("password_hash"),
        r.getBoolean("enabled"),
        true,
        true,
        true,
        org.springframework.security.core.authority.AuthorityUtils.createAuthorityList(
          "ROLE_" + r.getString("access_role")
        )
      );
      version = r.getInt("auth_version");
    }
  }

  @Bean
  UserDetailsService users(
    JdbcTemplate db,
    org.springframework.core.env.Environment env
  ) {
    return email ->
      db
        .query(
          email.startsWith("+") && !email.contains("@")
            ? "select * from members where phone=?" +
                (env.matchesProfiles("prod") ? " and phone_verified=true" : "")
            : "select * from members where email=?",
          (r, i) -> new Member(r),
          email.toLowerCase(Locale.ROOT)
        )
        .stream()
        .findFirst()
        .orElseThrow(() -> new UsernameNotFoundException("Unknown account"));
  }

  @Bean
  DaoAuthenticationProvider designationProvider(
    UserDetailsService users,
    BCryptPasswordEncoder encoder
  ) throws Exception {
    // A selected portal can only narrow access. Authorities always come from membership.
    var provider = new DaoAuthenticationProvider(users) {
      @Override
      protected void additionalAuthenticationChecks(
        UserDetails user,
        UsernamePasswordAuthenticationToken auth
      ) {
        super.additionalAuthenticationChecks(user, auth);
        if (
          auth.getDetails() instanceof String selected &&
          !selected.isBlank() &&
          user
            .getAuthorities()
            .stream()
            .noneMatch(a -> a.getAuthority().equals("ROLE_" + selected))
        ) throw new BadCredentialsException("Incorrect sign-in details");
      }
    };
    provider.setPasswordEncoder(encoder);
    return provider;
  }

  @Bean
  SecurityFilterChain security(
    HttpSecurity http,
    SignIn sign
  ) throws Exception {
    if (!sign.providers.isEmpty()) {
      http.oauth2Login(o ->
        o
          .clientRegistrationRepository(
            new org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository(
              sign.providers
            )
          )
          .authorizedClientRepository(sign.clients)
          .successHandler(sign::finish)
          .failureHandler((q, r, e) ->
            r.sendRedirect("/#signin?error=provider")
          )
      );
    }
    return http
      .authorizeHttpRequests(a ->
        a
          .requestMatchers(
            "/api/session",
            "/api/sms",
            "/api/feedback",
            "/api/code",
            "/api/reset",
            "/api/register",
            "/api/login",
            "/api/stripe/webhook"
          )
          .permitAll()
          .requestMatchers("/api/connect")
          .authenticated()
          .requestMatchers("/api/team/**", "/api/billing/**")
          .hasRole("ADMIN")
          .requestMatchers("/api/doctor/**")
          .hasRole("DOCTOR")
          .requestMatchers("/api/field/**")
          .hasRole("REP")
          .requestMatchers("/api/**")
          .hasAnyRole("ADMIN", "MANAGER")
          .requestMatchers(
            "/actuator/health",
            "/actuator/health/**",
            "/actuator/prometheus"
          )
          .permitAll()
          .requestMatchers("/actuator/**")
          .denyAll()
          .anyRequest()
          .permitAll()
      )
      .addFilterBefore(
        new Limit(),
        org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class
      )
      .csrf(c -> c.ignoringRequestMatchers("/api/stripe/webhook"))
      .formLogin(f ->
        f
          .loginProcessingUrl("/api/login")
          .authenticationDetailsSource(q ->
            Objects.toString(q.getParameter("designation"), "")
          )
          .successHandler((q, r, u) -> r.setStatus(204))
          .failureHandler((q, r, e) -> r.setStatus(401))
      )
      .logout(l ->
        l
          .logoutUrl("/api/logout")
          .invalidateHttpSession(true)
          .deleteCookies("JSESSIONID")
          .logoutSuccessHandler((q, r, u) -> r.setStatus(204))
      )
      .exceptionHandling(e ->
        e.authenticationEntryPoint((q, r, t) -> r.setStatus(401))
      )
      .headers(h ->
        h.contentSecurityPolicy(c ->
          c.policyDirectives(
            "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
          )
        )
      )
      .build();
  }

  static class Limit extends OncePerRequestFilter {

    final Map<String, Integer> hits = new HashMap<>();
    long window;

    synchronized boolean allow(String ip, int max) {
      long minute = System.currentTimeMillis() / 60000;
      if (minute != window) {
        window = minute;
        hits.clear();
      }
      return hits.merge(ip, 1, Integer::sum) <= max;
    }

    protected void doFilterInternal(
      HttpServletRequest q,
      HttpServletResponse r,
      FilterChain c
    ) throws IOException, ServletException {
      String path = q.getServletPath();
      if (
        Set.of(
          "/api/code",
          "/api/reset",
          "/api/register",
          "/api/login",
          "/api/sms",
          "/api/feedback",
          "/api/assistant"
        ).contains(path) &&
        !allow(
          q.getRemoteAddr() + path,
          path.endsWith("sms")
            ? 3
            : path.endsWith("register") || path.endsWith("code")
              ? 8
              : 25
        )
      ) {
        r.setStatus(429);
        return;
      }
      c.doFilter(q, r);
    }
  }
}
