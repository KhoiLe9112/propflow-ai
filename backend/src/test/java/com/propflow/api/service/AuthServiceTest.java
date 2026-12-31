package com.propflow.api.service;

import com.propflow.api.dto.ApiDtos.AuthLoginResponse;
import com.propflow.api.dto.ApiDtos.LoginRequest;
import com.propflow.api.entity.UserEntity;
import com.propflow.api.entity.UserRole;
import com.propflow.api.exception.ApiException;
import com.propflow.api.repository.UserRepository;
import com.propflow.api.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private JwtTokenProvider jwtTokenProvider;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        jwtTokenProvider = new JwtTokenProvider(
                "unit-test-secret-key-with-more-than-32-bytes-length",
                3600,
                "propflow-ai"
        );
        authService = new AuthService(userRepository, passwordEncoder, jwtTokenProvider);
    }

    @Test
    void runsDummyPasswordMatchWhenEmailNotFound() {
        when(userRepository.findByEmailIgnoreCase("missing@propflow-ai.example")).thenReturn(Optional.empty());
        when(passwordEncoder.matches(eq("wrong-pass"), anyString())).thenReturn(false);

        ApiException ex = assertThrows(ApiException.class, () ->
                authService.login(new LoginRequest("missing@propflow-ai.example", "wrong-pass")));

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
        assertEquals("UNAUTHORIZED", ex.getCode());
        verify(passwordEncoder).matches(eq("wrong-pass"), anyString());
    }

    @Test
    void rejectsInactiveUserWith401AfterPasswordCheck() {
        UserEntity inactive = new UserEntity();
        inactive.setId("usr-disabled-1");
        inactive.setEmail("disabled@propflow-ai.example");
        inactive.setFullName("Disabled User");
        inactive.setPasswordHash("$2a$10$dummyhashvaluefortesting000000000000000000000000000000");
        inactive.setRole(UserRole.ROLE_AGENT);
        inactive.setActive(false);

        when(userRepository.findByEmailIgnoreCase("disabled@propflow-ai.example")).thenReturn(Optional.of(inactive));
        when(passwordEncoder.matches("secret-pass", inactive.getPasswordHash())).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class, () ->
                authService.login(new LoginRequest("disabled@propflow-ai.example", "secret-pass")));

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
        verify(passwordEncoder).matches("secret-pass", inactive.getPasswordHash());
    }

    @Test
    void logsInActiveUserAndIssuesBearerJwt() {
        UserEntity active = new UserEntity();
        active.setId("usr-agent-001");
        active.setEmail("agent@propflow-ai.example");
        active.setFullName("Hannah Brooks");
        active.setPasswordHash("$2a$10$dummyhashvaluefortesting000000000000000000000000000000");
        active.setRole(UserRole.ROLE_AGENT);
        active.setActive(true);

        when(userRepository.findByEmailIgnoreCase("agent@propflow-ai.example")).thenReturn(Optional.of(active));
        when(passwordEncoder.matches("valid-pass-123", active.getPasswordHash())).thenReturn(true);

        AuthLoginResponse res = authService.login(new LoginRequest("Agent@PropFlow-AI.example", "valid-pass-123"));

        assertEquals("Bearer", res.tokenType());
        assertEquals(3600, res.expiresIn());
        assertEquals(UserRole.ROLE_AGENT, res.user().role());
        assertEquals("usr-agent-001", jwtTokenProvider.parseClaims(res.accessToken()).getSubject());
    }
}
