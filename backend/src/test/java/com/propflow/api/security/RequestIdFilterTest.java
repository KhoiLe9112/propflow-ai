package com.propflow.api.security;

import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RequestIdFilterTest {

    private final RequestIdFilter filter = new RequestIdFilter();

    @Test
    void preservesValidRequestIdAndClearsMdc() throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/v1/health");
        req.addHeader(RequestIdFilter.HEADER_NAME, "client_req-1234");
        MockHttpServletResponse res = new MockHttpServletResponse();
        AtomicReference<String> seenInChain = new AtomicReference<>();

        filter.doFilter(req, res, (request, response) -> seenInChain.set(MDC.get(RequestIdFilter.MDC_KEY)));

        assertEquals("client_req-1234", res.getHeader(RequestIdFilter.HEADER_NAME));
        assertEquals("client_req-1234", seenInChain.get());
        assertNull(MDC.get(RequestIdFilter.MDC_KEY));
    }

    @Test
    void rejectsMaliciousOrCrlfRequestIdHeader() throws Exception {
        String[] invalidIds = {
                "bad\r\nInjected-Header: evil",
                "trailing-newline\n",
                "abc",
                "<script>alert(1)</script>",
                "a".repeat(65)
        };

        for (String bad : invalidIds) {
            MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/v1/health");
            req.addHeader(RequestIdFilter.HEADER_NAME, bad);
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, (request, response) -> {});

            String assigned = res.getHeader(RequestIdFilter.HEADER_NAME);
            assertNotNull(assigned);
            assertNotEquals(bad, assigned);
            assertTrue(assigned.matches("^req_[a-f0-9]{12}$"));
            assertNull(MDC.get(RequestIdFilter.MDC_KEY));
        }
    }

    @Test
    void generatesRequestIdWhenMissing() throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/v1/health");
        MockHttpServletResponse res = new MockHttpServletResponse();
        filter.doFilter(req, res, (request, response) -> {});

        String assigned = res.getHeader(RequestIdFilter.HEADER_NAME);
        assertNotNull(assigned);
        assertTrue(assigned.matches("^req_[a-f0-9]{12}$"));
    }
}
