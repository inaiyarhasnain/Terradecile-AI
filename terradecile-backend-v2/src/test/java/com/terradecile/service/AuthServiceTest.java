package com.terradecile.service;

import com.terradecile.dto.Dtos.RegisterRequest;
import com.terradecile.repository.UserRepository;
import com.terradecile.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider tokenProvider;

    @InjectMocks
    private AuthService authService;

    @Test
    void registrationRejectsElevatedManagerRole() {
        RegisterRequest request = new RegisterRequest(
                "Jordan Lee", "jordan@example.com", "password123", "MANAGER");

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class, () -> authService.register(request));

        assertEquals("Only REP accounts can be created through sign-up", error.getMessage());
        verifyNoInteractions(userRepository, passwordEncoder, tokenProvider);
    }
}
