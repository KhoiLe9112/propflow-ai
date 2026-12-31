package com.propflow.api.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RateLimitFilterTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void returns429EnvelopeWithRetryAfterWhenLoginLimitExceeded() throws Exception {
        AtomicLong clock = new AtomicLong(1_700_000_000_000L);
        RateLimitFilter filter = new RateLimitFilter(objectMapper, true, false, 2, 2, 3, clock::get);

        for (int i = 0; i < 2; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/v1/auth/login");
            req.setRemoteAddr("198.51.100.10");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus());
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/v1/auth/login/");
        blockedReq.setRemoteAddr("198.51.100.10");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, new MockFilterChain());

        assertEquals(429, blockedRes.getStatus());
        assertNotNull(blockedRes.getHeader("Retry-After"));
        assertTrue(Integer.parseInt(blockedRes.getHeader("Retry-After")) >= 1);
        assertNotNull(blockedRes.getHeader(RequestIdFilter.HEADER_NAME));

        JsonNode json = objectMapper.readTree(blockedRes.getContentAsString());
        assertEquals("TOO_MANY_REQUESTS", json.path("error").path("code").asText());
        assertEquals(429, json.path("error").path("status").asInt());
        assertTrue(json.path("error").path("requestId").asText().startsWith("req_"));
        assertTrue(json.path("error").path("timestamp").asText().length() > 10);

        // After sliding window expires, requests are allowed again.
        clock.addAndGet(61_000L);
        MockHttpServletRequest retryReq = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        retryReq.setRemoteAddr("198.51.100.10");
        MockHttpServletResponse retryRes = new MockHttpServletResponse();
        filter.doFilter(retryReq, retryRes, new MockFilterChain());
        assertEquals(200, retryRes.getStatus());
    }

    @Test
    void ignoresSpoofedXForwardedForWhenTrustProxyIsFalse() throws Exception {
        AtomicLong clock = new AtomicLong(1_700_000_000_000L);
        RateLimitFilter filter = new RateLimitFilter(objectMapper, true, false, 1, 1, 2, clock::get);

        MockHttpServletRequest first = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        first.setRemoteAddr("203.0.113.5");
        first.addHeader("X-Forwarded-For", "1.1.1.1");
        MockHttpServletResponse firstRes = new MockHttpServletResponse();
        filter.doFilter(first, firstRes, new MockFilterChain());
        assertEquals(200, firstRes.getStatus());

        MockHttpServletRequest spoofed = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        spoofed.setRemoteAddr("203.0.113.5");
        spoofed.addHeader("X-Forwarded-For", "2.2.2.2");
        MockHttpServletResponse spoofedRes = new MockHttpServletResponse();
        filter.doFilter(spoofed, spoofedRes, new MockFilterChain());
        assertEquals(429, spoofedRes.getStatus());
    }

    @Test
    void honorsXForwardedForWhenTrustProxyIsTrue() throws Exception {
        AtomicLong clock = new AtomicLong(1_700_000_000_000L);
        RateLimitFilter filter = new RateLimitFilter(objectMapper, true, true, 1, 1, 2, clock::get);

        MockHttpServletRequest clientA = new MockHttpServletRequest("POST", "/api/v1/leads");
        clientA.setRemoteAddr("10.0.0.1");
        clientA.addHeader("X-Forwarded-For", "198.51.100.20, 10.0.0.1");
        MockHttpServletResponse resA = new MockHttpServletResponse();
        filter.doFilter(clientA, resA, new MockFilterChain());
        assertEquals(200, resA.getStatus());

        MockHttpServletRequest clientB = new MockHttpServletRequest("POST", "/api/v1/leads");
        clientB.setRemoteAddr("10.0.0.1");
        clientB.addHeader("X-Forwarded-For", "198.51.100.21, 10.0.0.1");
        MockHttpServletResponse resB = new MockHttpServletResponse();
        filter.doFilter(clientB, resB, new MockFilterChain());
        assertEquals(200, resB.getStatus());

        MockHttpServletRequest clientAAgain = new MockHttpServletRequest("POST", "/api/v1/leads");
        clientAAgain.setRemoteAddr("10.0.0.1");
        clientAAgain.addHeader("X-Forwarded-For", "198.51.100.20, 10.0.0.1");
        MockHttpServletResponse resAAgain = new MockHttpServletResponse();
        filter.doFilter(clientAAgain, resAAgain, new MockFilterChain());
        assertEquals(429, resAAgain.getStatus());
    }

    @Test
    void skipsOptionsAndUnlistedEndpoints() throws Exception {
        AtomicLong clock = new AtomicLong(1_700_000_000_000L);
        RateLimitFilter filter = new RateLimitFilter(objectMapper, true, false, 1, 1, 1, clock::get);

        for (int i = 0; i < 5; i++) {
            MockHttpServletRequest opt = new MockHttpServletRequest("OPTIONS", "/api/v1/auth/login");
            opt.setRemoteAddr("198.51.100.30");
            MockHttpServletResponse optRes = new MockHttpServletResponse();
            filter.doFilter(opt, optRes, new MockFilterChain());
            assertEquals(200, optRes.getStatus());

            MockHttpServletRequest getListings = new MockHttpServletRequest("GET", "/api/v1/listings");
            getListings.setRemoteAddr("198.51.100.30");
            MockHttpServletResponse getRes = new MockHttpServletResponse();
            filter.doFilter(getListings, getRes, new MockFilterChain());
            assertEquals(200, getRes.getStatus());
        }
    }
}
