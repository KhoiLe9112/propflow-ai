package com.propflow.api.service.llm;

import com.propflow.api.dto.ApiDtos.AIParseResultDto;
import com.propflow.api.entity.ParserMode;
import com.propflow.api.service.RuleBasedQueryParser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Optional LLM Function Calling integration hook.
 * Defaults to $0 deterministic RULE_BASED fallback whenever LLM_ENABLED=false,
 * LLM_API_KEY is missing, or any upstream LLM call fails/times out.
 */
@Component
public class LlmProviderClient implements AiParserPort {

    private static final Logger log = LoggerFactory.getLogger(LlmProviderClient.class);

    private final RuleBasedQueryParser fallbackParser;
    private final boolean llmEnabled;
    private final String apiKey;
    private final String provider;
    private final String model;
    private final int timeoutMs;

    public LlmProviderClient(
            RuleBasedQueryParser fallbackParser,
            @Value("${propflow.llm.enabled:false}") boolean llmEnabled,
            @Value("${propflow.llm.api-key:}") String apiKey,
            @Value("${propflow.llm.provider:}") String provider,
            @Value("${propflow.llm.model:}") String model,
            @Value("${propflow.llm.timeout-ms:4000}") int timeoutMs
    ) {
        this.fallbackParser = fallbackParser;
        this.llmEnabled = llmEnabled;
        this.apiKey = apiKey;
        this.provider = provider;
        this.model = model;
        this.timeoutMs = timeoutMs;
    }

    @Override
    public ParserMode activeMode() {
        return (llmEnabled && StringUtils.hasText(apiKey)) ? ParserMode.LLM_API : ParserMode.RULE_BASED;
    }

    @Override
    public AIParseResultDto parse(String query, Map<String, Object> context) {
        if (!llmEnabled) {
            return fallbackParser.parse(query);
        }

        if (!StringUtils.hasText(apiKey)) {
            log.warn("LLM_ENABLED=true but LLM_API_KEY is empty. Falling back safely to RULE_BASED parser.");
            return withFallbackWarning(
                    fallbackParser.parse(query),
                    "LLM API key is not configured — using deterministic rule-based parser."
            );
        }

        try {
            // Extension point for OpenAI / Gemini / Anthropic Function Calling (timeout: timeoutMs).
            // Currently falls back safely until a concrete provider HTTP transport is wired.
            log.info("LLM provider hook invoked (provider={}, model={}, timeoutMs={}); falling back to rule-based parser.",
                    provider, model, timeoutMs);
            return withFallbackWarning(
                    fallbackParser.parse(query),
                    "LLM provider transport is not active — safely fell back to rule-based parsing."
            );
        } catch (Exception ex) {
            log.warn("LLM parse failed ({}). Falling back safely to RULE_BASED parser.", ex.getMessage());
            return withFallbackWarning(
                    fallbackParser.parse(query),
                    "AI provider was temporarily unavailable — fell back to rule-based parsing."
            );
        }
    }

    private AIParseResultDto withFallbackWarning(AIParseResultDto base, String warning) {
        List<String> warnings = new ArrayList<>(base.warnings());
        if (!warnings.contains(warning)) {
            warnings.add(warning);
        }
        return new AIParseResultDto(
                base.originalQuery(),
                base.parsedFilters(),
                base.chips(),
                base.confidence(),
                ParserMode.RULE_BASED.name(),
                true,
                base.summary(),
                warnings
        );
    }
}
