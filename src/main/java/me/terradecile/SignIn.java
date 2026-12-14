package me.terradecile;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.*;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.registration.*;
import org.springframework.security.oauth2.client.web.HttpSessionOAuth2AuthorizedClientRepository;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
class SignIn {

  final List<ClientRegistration> providers = new ArrayList<>();
  final HttpSessionOAuth2AuthorizedClientRepository clients =
    new HttpSessionOAuth2AuthorizedClientRepository();
  final HttpSessionSecurityContextRepository contexts =
    new HttpSessionSecurityContextRepository();
  final UserDetailsService users;
  final JdbcTemplate db;
  final boolean prod;
  static final String PENDING = "verifiedProvider";

  record Pending(
    String provider,
    String subject,
    String email,
    String name,
    long expires
  ) implements java.io.Serializable {}

  void startNewAccount(
    String email,
    HttpServletRequest request,
    HttpServletResponse response
  ) {
    var user = (TerraDecile.Member) users.loadUserByUsername(email);
    if (
      !user.isEnabled()
    ) throw new org.springframework.security.authentication.DisabledException(
      "Account disabled"
    );
    user.eraseCredentials();
    var auth = UsernamePasswordAuthenticationToken.authenticated(
      user,
      null,
      user.getAuthorities()
    );
    // Discard anonymous state and the old CSRF token on the identity change.
    request.getSession().invalidate();
    var context = SecurityContextHolder.createEmptyContext();
    context.setAuthentication(auth);
    SecurityContextHolder.setContext(context);
    contexts.saveContext(context, request, response);
  }

  static Pending pending(HttpSession session) {
    if (
      session.getAttribute(PENDING) instanceof Pending p &&
      p.expires > Access.now()
    ) return p;
    return null;
  }

  SignIn(Environment env, JdbcTemplate db, UserDetailsService users) {
    this.users = users;
    this.db = db;
    prod = env.matchesProfiles("prod");
    String base = env.getProperty("PUBLIC_URL", "");
    if (
      !base.matches("https://[a-zA-Z0-9.:-]+") &&
      (prod || !base.matches("http://localhost:[0-9]+"))
    ) return;
    for (String provider : List.of("google", "github")) {
      String key = provider.toUpperCase(Locale.ROOT) + "_CLIENT_";
      String id = env.getProperty(key + "ID", ""),
        secret = env.getProperty(key + "SECRET", "");
      if (id.isBlank() || secret.isBlank()) continue;
      var b = provider.equals("google")
        ? CommonOAuth2Provider.GOOGLE.getBuilder(provider)
            .scope("email", "profile")
            .userInfoUri("https://www.googleapis.com/oauth2/v3/userinfo")
            .userNameAttributeName("sub")
        : CommonOAuth2Provider.GITHUB.getBuilder(provider).scope(
            "read:user",
            "user:email"
          );
      providers.add(
        b
          .clientId(id)
          .clientSecret(secret)
          .redirectUri(base + "/login/oauth2/code/" + provider)
          .build()
      );
    }
  }

  String githubEmail(HttpServletRequest q, OAuth2AuthenticationToken auth) {
    var client = clients.loadAuthorizedClient("github", auth, q);
    var emails = RestClient.create()
      .get()
      .uri("https://api.github.com/user/emails")
      .headers(h -> h.setBearerAuth(client.getAccessToken().getTokenValue()))
      .retrieve()
      .body(JsonNode.class);
    for (var row : emails)
      if (
        row.path("primary").asBoolean() && row.path("verified").asBoolean()
      ) return row.path("email").asText();
    return null;
  }

  void finish(
    HttpServletRequest q,
    HttpServletResponse r,
    Authentication authentication
  ) throws IOException {
    var auth = (OAuth2AuthenticationToken) authentication;
    String provider = auth.getAuthorizedClientRegistrationId();
    String dest = "/#signin?error=provider";
    var context = SecurityContextHolder.createEmptyContext();
    q.getSession().removeAttribute(PENDING);
    try {
      var profile = auth.getPrincipal();
      String subject = profile.getName();
      var linked = db.queryForList(
        "select email from providers where provider=? and subject=?",
        String.class,
        provider,
        subject
      );
      if (!linked.isEmpty()) {
        var user = users.loadUserByUsername(linked.getFirst());
        if (user.isEnabled()) {
          context.setAuthentication(
            UsernamePasswordAuthenticationToken.authenticated(
              user,
              null,
              user.getAuthorities()
            )
          );
          if (user instanceof TerraDecile.Member m) m.eraseCredentials();
          dest = "/#workspace";
        }
      } else {
        String email = provider.equals("github")
          ? githubEmail(q, auth)
          : Boolean.TRUE.equals(profile.getAttribute("email_verified"))
            ? profile.getAttribute("email")
            : null;
        if (email != null && !email.isBlank()) {
          email = email.toLowerCase(Locale.ROOT);
          String name = Objects.toString(profile.getAttribute("name"), "");
          q.getSession().setAttribute(
            PENDING,
            new Pending(provider, subject, email, name, Access.now() + 600)
          );
          boolean existing =
            db.queryForObject(
              "select count(*) from members where email=?",
              Integer.class,
              email
            ) > 0;
          dest = existing ? "/#signin?link=1" : "/#trial?provider=1";
        }
      }
    } catch (RuntimeException failure) {
      context.setAuthentication(null);
    } finally {
      clients.removeAuthorizedClient(provider, auth, q, r);
      SecurityContextHolder.setContext(context);
      contexts.saveContext(context, q, r);
    }
    r.sendRedirect(dest);
  }
}
