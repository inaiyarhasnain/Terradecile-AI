package com.terradecile.service;

import com.terradecile.dto.Dtos.AuthResponse;
import com.terradecile.dto.Dtos.CurrentUserView;
import com.terradecile.dto.Dtos.LoginRequest;
import com.terradecile.dto.Dtos.RegisterRequest;
import com.terradecile.entity.Role;
import com.terradecile.entity.User;
import com.terradecile.exception.BadCredentialsException;
import com.terradecile.repository.UserRepository;
import com.terradecile.security.JwtTokenProvider;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/** Handles sign in and sign up. Passwords are stored as BCrypt hashes. */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtTokenProvider tokenProvider) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
    }

    public AuthResponse login(LoginRequest request) {
        if (request == null || isBlank(request.email()) || isBlank(request.password())) {
            throw new IllegalArgumentException("Email and password are required");
        }
        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));
        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new BadCredentialsException("Invalid email or password");
        }
        return toResponse(user);
    }

    public AuthResponse register(RegisterRequest request) {
        if (request == null || isBlank(request.fullName()) || isBlank(request.email())
                || isBlank(request.password()) || isBlank(request.role())) {
            throw new IllegalArgumentException("Full name, email, password and role are required");
        }
        String email = request.email().trim().toLowerCase();
        if (!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new IllegalArgumentException("Please enter a valid email address");
        }
        if (request.password().length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters long");
        }

        Role role;
        try {
            role = Role.valueOf(request.role().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Role must be REP");
        }
        // Elevated accounts are created by the seeder only, never through public sign-up.
        if (role != Role.REP) {
            throw new IllegalArgumentException("Only REP accounts can be created through sign-up");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalStateException("An account with this email already exists");
        }

        User user = new User(email, passwordEncoder.encode(request.password()), request.fullName().trim(), role);
        userRepository.save(user);
        return toResponse(user);
    }

    public CurrentUserView currentUser(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BadCredentialsException("User account no longer exists"));
        return new CurrentUserView(user.getEmail(), user.getFullName(), user.getRole().name());
    }

    private AuthResponse toResponse(User user) {
        String token = tokenProvider.createToken(user.getEmail(), user.getRole().name());
        return new AuthResponse(token, user.getEmail(), user.getFullName(), user.getRole().name());
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
