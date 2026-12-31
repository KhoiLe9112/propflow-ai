package com.propflow.api.service;

import com.propflow.api.dto.ApiDtos.AIParseResultDto;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RuleBasedQueryParserTest {

    private final RuleBasedQueryParser parser = new RuleBasedQueryParser();

    @Test
    void parsesBedsMaxPriceTypeAndBackyard() {
        AIParseResultDto result = parser.parse("2-bedroom home under $650k with backyard");

        assertEquals("RULE_BASED", result.parserMode());
        assertFalse(result.fallbackUsed());
        assertEquals(2, result.parsedFilters().minBeds());
        assertEquals(650_000.0, result.parsedFilters().maxPrice());
        assertEquals(List.of("SINGLE_FAMILY"), result.parsedFilters().propertyTypes());
        assertEquals(List.of("backyard"), result.parsedFilters().amenities());
        assertEquals(4, result.chips().size());
        assertTrue(result.warnings().isEmpty());
    }

    @Test
    void swapsInvertedPriceRangeWithWarning() {
        AIParseResultDto result = parser.parse("between $900k and $500k in Austin");

        assertFalse(result.fallbackUsed());
        assertEquals("Austin", result.parsedFilters().city());
        assertEquals(500_000.0, result.parsedFilters().minPrice());
        assertEquals(900_000.0, result.parsedFilters().maxPrice());
        assertFalse(result.warnings().isEmpty());
        assertTrue(result.warnings().get(0).contains("swapped"));
    }

    @Test
    void triggersFallbackForNonsenseInput() {
        AIParseResultDto result = parser.parse("asdfghjkl 123");

        assertTrue(result.fallbackUsed());
        assertEquals(0.0, result.confidence());
        assertTrue(result.chips().isEmpty());
        assertFalse(result.warnings().isEmpty());
    }
}
