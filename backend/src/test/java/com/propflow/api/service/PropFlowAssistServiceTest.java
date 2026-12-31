package com.propflow.api.service;

import com.propflow.api.dto.ApiDtos.AIParseResultDto;
import com.propflow.api.dto.ApiDtos.AssistChatRequest;
import com.propflow.api.dto.ApiDtos.AssistChatResponse;
import com.propflow.api.dto.ApiDtos.ListingListResponse;
import com.propflow.api.dto.ApiDtos.PaginationMeta;
import com.propflow.api.entity.ListingEntity;
import com.propflow.api.entity.ListingStatus;
import com.propflow.api.entity.PropertyType;
import com.propflow.api.repository.ListingRepository;
import com.propflow.api.repository.SearchAuditLogRepository;
import com.propflow.api.service.llm.LlmProviderClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PropFlowAssistServiceTest {

    @Mock
    private ListingService listingService;

    @Mock
    private ListingRepository listingRepository;

    @Mock
    private SearchAuditLogRepository auditLogRepository;

    private PropFlowAssistService assistService;
    private LlmProviderClient llmClient;

    @BeforeEach
    void setUp() {
        RuleBasedQueryParser parser = new RuleBasedQueryParser();
        llmClient = new LlmProviderClient(parser, false, "", "", "", 4000);
        assistService = new PropFlowAssistService(llmClient, listingService, listingRepository, auditLogRepository);
    }

    @Test
    void detectsScheduleTourIntent() {
        ListingEntity listing = sampleListing("lst-aus-001", "Sunlit Craftsman", "Austin", 625000, 1840);
        when(listingRepository.findById("lst-aus-001")).thenReturn(Optional.of(listing));

        AssistChatResponse res = assistService.chat(new AssistChatRequest("Schedule a tour", "lst-aus-001"), null);

        assertEquals("SCHEDULE_TOUR", res.intent());
        assertTrue(res.openTourForm());
        assertEquals("lst-aus-001", res.suggestedListingId());
        assertEquals("RULE_BASED", res.parserMode());
    }

    @Test
    void advisesOnActiveListingWithMortgageAndComparison() {
        ListingEntity target = sampleListing("lst-aus-001", "Sunlit Craftsman", "Austin", 625000, 1840);
        ListingEntity peer = sampleListing("lst-aus-002", "Skyline Condo", "Austin", 485000, 1280);
        when(listingRepository.findById("lst-aus-001")).thenReturn(Optional.of(target));
        when(listingService.findCityPeers("Austin")).thenReturn(List.of(target, peer));

        AssistChatResponse res = assistService.chat(new AssistChatRequest("Analyze this home", "lst-aus-001"), null);

        assertEquals("ADVISE_LISTING", res.intent());
        assertFalse(res.openTourForm());
        assertTrue(res.reply().contains("Estimated payment"));
        assertTrue(res.reply().contains("Austin average"));
    }

    @Test
    void routesNaturalLanguageSearchAndFallbackSafely() {
        when(listingService.listListings(
                any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), anyInt(), anyInt()
        )).thenReturn(new ListingListResponse(List.of(), new PaginationMeta(1, 1, 3, 3, true)));

        AssistChatResponse searchRes = assistService.chat(
                new AssistChatRequest("3 bed house in Austin under $700k", null), null);
        assertEquals("SEARCH", searchRes.intent());
        assertNotNull(searchRes.parsed());
        assertTrue(searchRes.reply().contains("3 homes"));

        AssistChatResponse fallbackRes = assistService.chat(
                new AssistChatRequest("asdfghjkl", null), null);
        assertEquals("FALLBACK", fallbackRes.intent());
    }

    @Test
    void llmClientFallsBackWhenEnabledWithoutApiKey() {
        LlmProviderClient misconfigured = new LlmProviderClient(new RuleBasedQueryParser(), true, "", "openai", "gpt-4o-mini", 4000);
        AIParseResultDto res = misconfigured.parse("2-bedroom condo in Seattle", null);

        assertEquals("RULE_BASED", res.parserMode());
        assertTrue(res.fallbackUsed());
        assertFalse(res.warnings().isEmpty());
    }

    private ListingEntity sampleListing(String id, String title, String city, double price, int sqft) {
        ListingEntity e = new ListingEntity();
        e.setId(id);
        e.setTitle(title);
        e.setCity(city);
        e.setState("TX");
        e.setPrice(BigDecimal.valueOf(price));
        e.setSqft(sqft);
        e.setAnnualPropertyTax(BigDecimal.valueOf(8400));
        e.setAnnualInsuranceEstimate(BigDecimal.valueOf(1920));
        e.setHoaFeeMonthly(BigDecimal.valueOf(45));
        e.setAmenities(List.of("backyard", "garage"));
        e.setPropertyType(PropertyType.SINGLE_FAMILY);
        e.setStatus(ListingStatus.FOR_SALE);
        return e;
    }
}
