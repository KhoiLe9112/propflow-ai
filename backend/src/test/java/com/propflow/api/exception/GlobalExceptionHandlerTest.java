package com.propflow.api.exception;

import com.propflow.api.dto.ApiDtos.ApiErrorEnvelope;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void handlesNoResourceFoundAs404JsonEnvelope() {
        NoResourceFoundException ex = new NoResourceFoundException(HttpMethod.GET, "/api/v1/leads/analytics");

        ResponseEntity<ApiErrorEnvelope> response = handler.handleNoResourceFound(ex);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("NOT_FOUND", response.getBody().error().code());
        assertEquals(404, response.getBody().error().status());
        assertNotNull(response.getBody().error().requestId());
    }

    @Test
    void handlesNoHandlerFoundAs404JsonEnvelope() {
        NoHandlerFoundException ex = new NoHandlerFoundException("GET", "/api/v1/unknown", HttpHeaders.EMPTY);

        ResponseEntity<ApiErrorEnvelope> response = handler.handleNoHandlerFound(ex);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("NOT_FOUND", response.getBody().error().code());
        assertEquals(404, response.getBody().error().status());
    }

    @Test
    void handlesMethodNotSupportedAs405WithAllowHeader() {
        HttpRequestMethodNotSupportedException ex =
                new HttpRequestMethodNotSupportedException("DELETE", Set.of("GET"));

        ResponseEntity<ApiErrorEnvelope> response = handler.handleMethodNotAllowed(ex);

        assertEquals(HttpStatus.METHOD_NOT_ALLOWED, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("METHOD_NOT_ALLOWED", response.getBody().error().code());
        assertEquals(405, response.getBody().error().status());
        assertTrue(response.getHeaders().getAllow().contains(HttpMethod.GET));
    }
}
