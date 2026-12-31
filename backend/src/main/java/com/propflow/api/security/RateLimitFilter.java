package com.propflow.api.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.propflow.api.dto.ApiDtos.ApiErrorEnvelope;
import com.propflow.api.exception.GlobalExceptionHandler;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.LongSupplier;

/**
 * In-memory per-IP sliding-window rate limiter for brute-force and abuse protection.
 * Runs inside the Spring Security filter chain AFTER CorsFilter so 429 responses
 * still include proper CORS headers for browser clients.
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);

    private static final long WINDOW_MS = 60_000L;
    private static final int CLEANUP_INTERVAL = 256;
    private static final int MAX_TRACKED_KEYS = 10_000;
    private static final int MAX_IP_HEADER_LENGTH = 64;

    private final ObjectMapper objectMapper;
    private final boolean enabled;
    private final boolean trustProxy;
    private final int authLoginPerMinute;
    private final int leadCreatePerMinute;
    private final int aiPerMinute;
    private final LongSupplier clockMillis;

    private final ConcurrentHashMap<String, WindowBucket> buckets = new ConcurrentHashMap<>();
    private final AtomicInteger opsSinceCleanup = new AtomicInteger(0);

    public RateLimitFilter(
            ObjectMapper objectMapper,
            boolean enabled,
            boolean trustProxy,
            int authLoginPerMinute,
            int leadCreatePerMinute,
            int aiPerMinute
    ) {
        this(objectMapper, enabled, trustProxy, authLoginPerMinute, leadCreatePerMinute, aiPerMinute, System::currentTimeMillis);
    }

    public RateLimitFilter(
            ObjectMapper objectMapper,
            boolean enabled,
            boolean trustProxy,
            int authLoginPerMinute,
            int leadCreatePerMinute,
            int aiPerMinute,
            LongSupplier clockMillis
    ) {
        this.objectMapper = objectMapper;
        this.enabled = enabled;
        this.trustProxy = trustProxy;
        this.authLoginPerMinute = Math.max(1, authLoginPerMinute);
        this.leadCreatePerMinute = Math.max(1, leadCreatePerMinute);
        this.aiPerMinute = Math.max(1, aiPerMinute);
        this.clockMillis = clockMillis;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if (!enabled || "OPTIONS".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        LimitRule rule = resolveRule(request);
        if (rule == null) {
            filterChain.doFilter(request, response);
            return;
        }

        long nowMs = clockMillis.getAsLong();
        if (opsSinceCleanup.incrementAndGet() >= CLEANUP_INTERVAL) {
            opsSinceCleanup.set(0);
            pruneExpired(nowMs);
        }

        String clientIp = resolveClientIp(request);
        String bucketKey = rule.bucketName() + ":" + clientIp;

        if (!buckets.containsKey(bucketKey) && buckets.size() >= MAX_TRACKED_KEYS) {
            pruneExpired(nowMs);
            if (buckets.size() >= MAX_TRACKED_KEYS) {
                log.warn("Rate limit tracker reached capacity ({} keys); rejecting new bucket '{}'.",
                        MAX_TRACKED_KEYS, rule.bucketName());
                writeTooManyRequests(response, 60L);
                return;
            }
        }

        WindowBucket bucket = buckets.computeIfAbsent(bucketKey, k -> new WindowBucket());
        long retryAfterSeconds = bucket.tryAcquire(nowMs, WINDOW_MS, rule.limit());
        if (retryAfterSeconds > 0) {
            writeTooManyRequests(response, retryAfterSeconds);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private LimitRule resolveRule(HttpServletRequest request) {
        if (!"POST".equalsIgnoreCase(request.getMethod())) {
            return null;
        }
        String path = normalizePath(request);
        return switch (path) {
            case "/api/v1/auth/login" -> new LimitRule("auth-login", authLoginPerMinute);
            case "/api/v1/leads" -> new LimitRule("lead-create", leadCreatePerMinute);
            case "/api/v1/search/ai-parse", "/api/v1/assist/chat" -> new LimitRule("ai-endpoint", aiPerMinute);
            default -> null;
        };
    }

    private String normalizePath(HttpServletRequest request) {
        String uri = request.getRequestURI();
        if (uri == null) {
            return "";
        }
        String contextPath = request.getContextPath();
        if (StringUtils.hasText(contextPath) && uri.startsWith(contextPath)) {
            uri = uri.substring(contextPath.length());
        }
        while (uri.length() > 1 && uri.endsWith("/")) {
            uri = uri.substring(0, uri.length() - 1);
        }
        return uri;
    }

    String resolveClientIp(HttpServletRequest request) {
        if (trustProxy) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (StringUtils.hasText(forwarded)) {
                int commaIdx = forwarded.indexOf(',');
                String firstIp = (commaIdx >= 0 ? forwarded.substring(0, commaIdx) : forwarded).trim();
                if (!firstIp.isEmpty()) {
                    return firstIp.length() <= MAX_IP_HEADER_LENGTH
                            ? firstIp
                            : firstIp.substring(0, MAX_IP_HEADER_LENGTH);
                }
            }
        }
        String remoteAddr = request.getRemoteAddr();
        return StringUtils.hasText(remoteAddr) ? remoteAddr.trim() : "unknown";
    }

    private void pruneExpired(long nowMs) {
        Iterator<Map.Entry<String, WindowBucket>> it = buckets.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, WindowBucket> entry = it.next();
            if (entry.getValue().isExpired(nowMs, WINDOW_MS)) {
                it.remove();
            }
        }
    }

    private void writeTooManyRequests(HttpServletResponse response, long retryAfterSeconds) throws IOException {
        ApiErrorEnvelope body = GlobalExceptionHandler.buildEnvelope(
                "TOO_MANY_REQUESTS",
                "Too many requests. Please wait a moment before trying again.",
                HttpStatus.TOO_MANY_REQUESTS.value(),
                List.of()
        );
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setHeader("Retry-After", String.valueOf(Math.max(1L, retryAfterSeconds)));
        response.setHeader(RequestIdFilter.HEADER_NAME, body.error().requestId());
        objectMapper.writeValue(response.getOutputStream(), body);
    }

    private record LimitRule(String bucketName, int limit) {}

    private static final class WindowBucket {
        private final Deque<Long> timestamps = new ArrayDeque<>();

        synchronized long tryAcquire(long nowMs, long windowMs, int maxRequests) {
            evictOlderThan(nowMs - windowMs);
            if (timestamps.size() >= maxRequests) {
                long oldest = timestamps.peekFirst();
                long remainingMs = Math.max(1L, (oldest + windowMs) - nowMs);
                return Math.max(1L, (remainingMs + 999L) / 1000L);
            }
            timestamps.addLast(nowMs);
            return 0L;
        }

        synchronized boolean isExpired(long nowMs, long windowMs) {
            evictOlderThan(nowMs - windowMs);
            return timestamps.isEmpty();
        }

        private void evictOlderThan(long cutoffMs) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoffMs) {
                timestamps.pollFirst();
            }
        }
    }
}
