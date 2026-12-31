package com.propflow.api.controller;

import com.propflow.api.dto.ApiDtos.HealthResponse;
import com.propflow.api.service.llm.AiParserPort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/api/v1")
public class HealthController {

    private final JdbcTemplate jdbcTemplate;
    private final AiParserPort aiParserPort;
    private final String version;

    public HealthController(
            JdbcTemplate jdbcTemplate,
            AiParserPort aiParserPort,
            @Value("${propflow.version:2.0.0}") String version
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.aiParserPort = aiParserPort;
        this.version = version;
    }

    @GetMapping("/health")
    public HealthResponse getHealth() {
        boolean dbUp = isDatabaseUp();
        return new HealthResponse(
                dbUp ? "ok" : "degraded",
                version,
                "api",
                dbUp ? "up" : "down",
                aiParserPort.activeMode().name(),
                Instant.now().toString()
        );
    }

    private boolean isDatabaseUp() {
        try {
            Integer result = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            return result != null && result == 1;
        } catch (Exception ex) {
            return false;
        }
    }
}
