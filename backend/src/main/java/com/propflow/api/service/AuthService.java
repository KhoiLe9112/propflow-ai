package com.propflow.api.service;

import com.propflow.api.dto.ApiDtos.AuthLoginResponse;
import com.propflow.api.dto.ApiDtos.LoginRequest;
import com.propflow.api.dto.ApiDtos.UserProfileDto;
import com.propflow.api.entity.UserEntity;
import com.propflow.api.exception.ApiException;
import com.propflow.api.repository.UserRepository;
import com.propflow.api.security.AuthPrincipal;
import com.propflow.api.security.JwtTokenProvider;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    /**
     * Runtime-generated dummy BCrypt hash used when an email is not found so
     * response latency matches a real password comparison (timing enumeration defense)
     * without committing any static hash string into source control.
     */
    private static final String DUMMY_BCRYPT_HASH =
            new BCryptPasswordEncoder().encode("propflow-dummy-" + UUID.randomUUID());

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Transactional(readOnly = true)
    public AuthLoginResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        Optional<UserEntity> userOpt = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (userOpt.isEmpty()) {
            passwordEncoder.matches(request.password(), DUMMY_BCRYPT_HASH);
            throw ApiException.unauthorized("Invalid email or password.");
        }

        UserEntity user = userOpt.get();
        boolean passwordMatches = passwordEncoder.matches(request.password(), user.getPasswordHash());
        if (!user.isActive() || !passwordMatches) {
            throw ApiException.unauthorized("Invalid email or password.");
        }

        String token = jwtTokenProvider.generateToken(user.getId(), user.getEmail(), user.getRole());
        return new AuthLoginResponse(
                token,
                "Bearer",
                jwtTokenProvider.getExpirationSeconds(),
                toProfile(user)
        );
    }

    @Transactional(readOnly = true)
    public UserProfileDto getCurrentUser(AuthPrincipal principal) {
        if (principal == null || principal.userId() == null) {
            throw ApiException.unauthorized("Authentication is required to access this resource.");
        }
        UserEntity user = userRepository.findById(principal.userId())
                .filter(UserEntity::isActive)
                .orElseThrow(() -> ApiException.unauthorized("Authentication is required to access this resource."));
        return toProfile(user);
    }

    public UserProfileDto toProfile(UserEntity user) {
        return new UserProfileDto(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                user.isActive()
        );
    }
}
