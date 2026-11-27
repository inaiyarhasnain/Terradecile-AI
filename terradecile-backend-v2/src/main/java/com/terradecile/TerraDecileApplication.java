package com.terradecile;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.web.embedded.tomcat.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;

/**
 * Entry point. Run this class (or `mvn spring-boot:run`) to start the API on port 8085.
 * UserDetailsServiceAutoConfiguration is excluded because we do our own JWT login,
 * so Spring should not create a throw-away default user.
 */
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class TerraDecileApplication {

    public static void main(String[] args) {
        SpringApplication.run(TerraDecileApplication.class, args);
    }

    /** Uses Tomcat's asynchronous connector, which is compatible with the local Windows JDK. */
    @Bean
    WebServerFactoryCustomizer<TomcatServletWebServerFactory> tomcatConnector() {
        return factory -> factory.setProtocol("org.apache.coyote.http11.Http11Nio2Protocol");
    }
}
