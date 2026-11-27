package com.terradecile.controller;

import com.terradecile.dto.Dtos.CurrentUserView;
import com.terradecile.service.AuthService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final AuthService authService;

    public UserController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/me")
    public CurrentUserView currentUser(Authentication authentication) {
        return authService.currentUser(authentication.getName());
    }
}
