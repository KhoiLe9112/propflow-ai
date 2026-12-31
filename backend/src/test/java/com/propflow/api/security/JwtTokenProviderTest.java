package com.propflow.api.security;

import com.propflow.api.entity.UserRole;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtTokenProviderTest {

    private static final String TEST_SECRET = "unit-test-secret-key-with-more-than-32-bytes-length";

    @Test
    void generatesAndParsesValidJwt() {
        JwtTokenProvider provider = new JwtTokenProvider(TEST_SECRET, 3600, "propflow-ai");
        String token = provider.generateToken("usr-agent-001", "agent@propflow-ai.example", UserRole.ROLE_AGENT);

        assertTrue(provider.validateToken(token));
        Claims claims = provider.parseClaims(token);
        assertEquals("usr-agent-001", claims.getSubject());
        assertEquals("agent@propflow-ai.example", claims.get("email", String.class));
        assertEquals("ROLE_AGENT", claims.get("role", String.class));
        assertEquals("propflow-ai", claims.getIssuer());
    }

    @Test
    void rejectsTamperedTokenAndShortSecret() {
        JwtTokenProvider provider = new JwtTokenProvider(TEST_SECRET, 3600, "propflow-ai");
        assertFalse(provider.validateToken("not.a.valid.token"));
        assertThrows(IllegalArgumentException.class, () -> new JwtTokenProvider("too-short", 3600, "propflow-ai"));
    }
}
