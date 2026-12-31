package com.propflow.api.config;

import com.propflow.api.entity.UserEntity;
import com.propflow.api.entity.UserRole;
import com.propflow.api.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/**
 * Seeds optional local/sandbox demo accounts from environment variables.
 * Never hardcodes plaintext passwords or predictable hashes in Flyway migrations.
 */
@Component
public class DemoUserSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoUserSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean enabled;
    private final String buyerEmail;
    private final String buyerFullName;
    private final String buyerPassword;
    private final String agentEmail;
    private final String agentFullName;
    private final String agentPassword;

    public DemoUserSeeder(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${propflow.seed.demo-users-enabled:false}") boolean enabled,
            @Value("${propflow.seed.buyer-email:buyer@propflow-ai.example}") String buyerEmail,
            @Value("${propflow.seed.buyer-full-name:Alex Chen}") String buyerFullName,
            @Value("${propflow.seed.buyer-password:}") String buyerPassword,
            @Value("${propflow.seed.agent-email:agent@propflow-ai.example}") String agentEmail,
            @Value("${propflow.seed.agent-full-name:Hannah Brooks}") String agentFullName,
            @Value("${propflow.seed.agent-password:}") String agentPassword
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.enabled = enabled;
        this.buyerEmail = buyerEmail;
        this.buyerFullName = buyerFullName;
        this.buyerPassword = buyerPassword;
        this.agentEmail = agentEmail;
        this.agentFullName = agentFullName;
        this.agentPassword = agentPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!enabled) {
            log.info("DemoUserSeeder is disabled (SEED_DEMO_USERS_ENABLED=false).");
            return;
        }
        seedUser("usr-buyer-001", buyerEmail, buyerFullName, buyerPassword, UserRole.ROLE_BUYER, "SEED_DEMO_BUYER_PASSWORD");
        seedUser("usr-agent-001", agentEmail, agentFullName, agentPassword, UserRole.ROLE_AGENT, "SEED_DEMO_AGENT_PASSWORD");
    }

    private static final int MIN_RECOMMENDED_PASSWORD_LENGTH = 12;

    private void seedUser(
            String id,
            String email,
            String fullName,
            String rawPassword,
            UserRole role,
            String envVarName
    ) {
        if (!StringUtils.hasText(rawPassword)) {
            log.warn("Skipping sandbox user '{}' because {} is not set.", email, envVarName);
            return;
        }
        if (rawPassword.length() < MIN_RECOMMENDED_PASSWORD_LENGTH) {
            log.warn("Sandbox password in {} is shorter than {} characters. Use a stronger password outside local dev.",
                    envVarName, MIN_RECOMMENDED_PASSWORD_LENGTH);
        }
        String normalizedEmail = email.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            return;
        }
        UserEntity user = new UserEntity();
        user.setId(id);
        user.setEmail(normalizedEmail);
        user.setFullName(fullName);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setActive(true);
        userRepository.save(user);
        log.info("Seeded sandbox user '{}' with role {}.", normalizedEmail, role);
    }
}
