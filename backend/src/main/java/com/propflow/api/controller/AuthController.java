package com.propflow.api.controller;

import com.propflow.api.dto.ApiDtos.AuthLoginResponse;
import com.propflow.api.dto.ApiDtos.LoginRequest;
import com.propflow.api.dto.ApiDtos.UserProfileDto;
import com.propflow.api.security.AuthPrincipal;
import com.propflow.api.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public AuthLoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public UserProfileDto getCurrentUser(Authentication authentication) {
        AuthPrincipal principal = (authentication != null && authentication.getPrincipal() instanceof AuthPrincipal p)
                ? p
                : null;
        return authService.getCurrentUser(principal);
    }
}
