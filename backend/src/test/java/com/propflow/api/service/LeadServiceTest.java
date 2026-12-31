package com.propflow.api.service;

import com.propflow.api.dto.ApiDtos.CreateLeadRequest;
import com.propflow.api.dto.ApiDtos.LeadDto;
import com.propflow.api.dto.ApiDtos.UpdateLeadRequest;
import com.propflow.api.entity.LeadEntity;
import com.propflow.api.entity.LeadSource;
import com.propflow.api.entity.LeadStatus;
import com.propflow.api.entity.ListingEntity;
import com.propflow.api.entity.TourTimeSlot;
import com.propflow.api.exception.ApiException;
import com.propflow.api.repository.LeadRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LeadServiceTest {

    @Mock
    private LeadRepository leadRepository;

    @Mock
    private ListingService listingService;

    private LeadService leadService;

    @BeforeEach
    void setUp() {
        leadService = new LeadService(leadRepository, listingService);
    }

    @Test
    void rejectsCreateLeadWithPastPreferredDateUtc() {
        String yesterday = LocalDate.now(ZoneOffset.UTC).minusDays(1).toString();
        CreateLeadRequest req = new CreateLeadRequest(
                "lst-aus-001",
                "Taylor Buyer",
                "taylor@example.com",
                null,
                yesterday,
                "MORNING",
                "Looking to tour.",
                "ORGANIC_SEARCH",
                null
        );

        ApiException ex = assertThrows(ApiException.class, () -> leadService.createLead(req));
        assertEquals(HttpStatus.UNPROCESSABLE_ENTITY, ex.getStatus());
        assertEquals("VALIDATION_ERROR", ex.getCode());
    }

    @Test
    void rejectsEmptyPatchPayloadWith400() {
        ApiException ex = assertThrows(ApiException.class, () ->
                leadService.updateLead("lead-001", new UpdateLeadRequest(null, null, null, null)));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals("BAD_REQUEST", ex.getCode());
    }

    @Test
    void rejectsPatchMovingPreferredDateIntoPastUtc() {
        LocalDate tomorrow = LocalDate.now(ZoneOffset.UTC).plusDays(1);
        LocalDate yesterday = LocalDate.now(ZoneOffset.UTC).minusDays(1);
        LeadEntity existing = sampleLead("lead-001", tomorrow);

        when(leadRepository.findById("lead-001")).thenReturn(Optional.of(existing));

        ApiException ex = assertThrows(ApiException.class, () ->
                leadService.updateLead("lead-001", new UpdateLeadRequest(null, yesterday.toString(), null, null)));

        assertEquals(HttpStatus.UNPROCESSABLE_ENTITY, ex.getStatus());
        assertEquals("VALIDATION_ERROR", ex.getCode());
    }

    @Test
    void allowsPatchKeepingExistingHistoricalDateWhileUpdatingStatus() {
        LocalDate pastDate = LocalDate.now(ZoneOffset.UTC).minusDays(5);
        LeadEntity existing = sampleLead("lead-002", pastDate);

        when(leadRepository.findById("lead-002")).thenReturn(Optional.of(existing));
        when(leadRepository.save(any(LeadEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        LeadDto updated = leadService.updateLead(
                "lead-002",
                new UpdateLeadRequest("CONTACTED", pastDate.toString(), null, "Called buyer")
        );

        assertEquals("CONTACTED", updated.status());
        assertEquals(pastDate.toString(), updated.preferredDate());
        assertEquals("Called buyer", updated.message());
    }

    private LeadEntity sampleLead(String id, LocalDate preferredDate) {
        ListingEntity listing = new ListingEntity();
        listing.setId("lst-aus-001");
        listing.setTitle("Sunlit Craftsman");

        LeadEntity lead = new LeadEntity();
        lead.setId(id);
        lead.setListing(listing);
        lead.setBuyerName("Alex Buyer");
        lead.setBuyerEmail("alex@example.com");
        lead.setPreferredDate(preferredDate);
        lead.setPreferredTimeSlot(TourTimeSlot.AFTERNOON);
        lead.setStatus(LeadStatus.NEW);
        lead.setSource(LeadSource.ORGANIC_SEARCH);
        lead.setCreatedAt(Instant.now());
        lead.setUpdatedAt(Instant.now());
        return lead;
    }
}
