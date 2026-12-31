package com.propflow.api.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.propflow.api.dto.ApiDtos.ApiErrorEnvelope;
import com.propflow.api.exception.GlobalExceptionHandler;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

@Component
public class RestAuthEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    public RestAuthEntryPoint(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException
    ) throws IOException {
        ApiErrorEnvelope body = GlobalExceptionHandler.buildEnvelope(
                "UNAUTHORIZED",
                "Authentication is required to access this resource.",
                HttpStatus.UNAUTHORIZED.value(),
                List.of()
        );
        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        if (response.getHeader(RequestIdFilter.HEADER_NAME) == null) {
            response.setHeader(RequestIdFilter.HEADER_NAME, body.error().requestId());
        }
        objectMapper.writeValue(response.getOutputStream(), body);
    }
}
