package com.propflow.api.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "search_audit_logs")
public class SearchAuditLogEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "endpoint", length = 24, nullable = false)
    private AuditEndpoint endpoint;

    @Column(name = "raw_query", length = 300, nullable = false)
    private String rawQuery;

    @Enumerated(EnumType.STRING)
    @Column(name = "intent", length = 24)
    private AssistIntent intent;

    @Enumerated(EnumType.STRING)
    @Column(name = "parser_mode", length = 20, nullable = false)
    private ParserMode parserMode;

    @Column(name = "fallback_used", nullable = false)
    private boolean fallbackUsed;

    @Column(name = "confidence", precision = 4, scale = 3)
    private BigDecimal confidence;

    @Column(name = "result_count")
    private Integer resultCount;

    @Column(name = "user_id", length = 64)
    private String userId;

    @Column(name = "latency_ms", nullable = false)
    private int latencyMs;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public AuditEndpoint getEndpoint() { return endpoint; }
    public void setEndpoint(AuditEndpoint endpoint) { this.endpoint = endpoint; }

    public String getRawQuery() { return rawQuery; }
    public void setRawQuery(String rawQuery) { this.rawQuery = rawQuery; }

    public AssistIntent getIntent() { return intent; }
    public void setIntent(AssistIntent intent) { this.intent = intent; }

    public ParserMode getParserMode() { return parserMode; }
    public void setParserMode(ParserMode parserMode) { this.parserMode = parserMode; }

    public boolean isFallbackUsed() { return fallbackUsed; }
    public void setFallbackUsed(boolean fallbackUsed) { this.fallbackUsed = fallbackUsed; }

    public BigDecimal getConfidence() { return confidence; }
    public void setConfidence(BigDecimal confidence) { this.confidence = confidence; }

    public Integer getResultCount() { return resultCount; }
    public void setResultCount(Integer resultCount) { this.resultCount = resultCount; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public int getLatencyMs() { return latencyMs; }
    public void setLatencyMs(int latencyMs) { this.latencyMs = latencyMs; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
