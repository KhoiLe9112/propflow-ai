package com.propflow.api.service;

import com.propflow.api.dto.ApiDtos.ApiErrorDetail;
import com.propflow.api.dto.ApiDtos.CreateLeadRequest;
import com.propflow.api.dto.ApiDtos.LeadDto;
import com.propflow.api.dto.ApiDtos.LeadListResponse;
import com.propflow.api.dto.ApiDtos.PaginationMeta;
import com.propflow.api.dto.ApiDtos.UpdateLeadRequest;
import com.propflow.api.entity.LeadEntity;
import com.propflow.api.entity.LeadSource;
import com.propflow.api.entity.LeadStatus;
import com.propflow.api.entity.ListingEntity;
import com.propflow.api.entity.TourTimeSlot;
import com.propflow.api.exception.ApiException;
import com.propflow.api.repository.LeadRepository;
import jakarta.persistence.criteria.Fetch;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class LeadService {

    private static final int MAX_QUERY_LENGTH = 120;
    private static final int MAX_PAGE = 1000;

    private final LeadRepository leadRepository;
    private final ListingService listingService;

    public LeadService(LeadRepository leadRepository, ListingService listingService) {
        this.leadRepository = leadRepository;
        this.listingService = listingService;
    }

    @Transactional(readOnly = true)
    public LeadListResponse listLeads(String status, String source, String q, int page, int pageSize) {
        LeadStatus parsedStatus = parseStatus(status, "status", false);
        LeadSource parsedSource = parseSource(source);

        int safePage = Math.min(MAX_PAGE, Math.max(1, page));
        int safePageSize = Math.min(100, Math.max(1, pageSize));
        Pageable pageable = PageRequest.of(
                safePage - 1,
                safePageSize,
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );

        final String normalizedQ = StringUtils.hasText(q)
                ? q.trim().substring(0, Math.min(q.trim().length(), MAX_QUERY_LENGTH)).toLowerCase(Locale.ROOT)
                : null;

        Specification<LeadEntity> spec = (root, query, cb) -> {
            Join<LeadEntity, ListingEntity> listingJoin = null;
            if (query != null && Long.class != query.getResultType() && long.class != query.getResultType()) {
                Fetch<LeadEntity, ListingEntity> listingFetch = root.fetch("listing", JoinType.INNER);
                if (normalizedQ != null) {
                    @SuppressWarnings("unchecked")
                    Join<LeadEntity, ListingEntity> reused = (Join<LeadEntity, ListingEntity>) listingFetch;
                    listingJoin = reused;
                }
            } else if (normalizedQ != null) {
                listingJoin = root.<LeadEntity, ListingEntity>join("listing", JoinType.INNER);
            }

            List<Predicate> predicates = new ArrayList<>();
            if (parsedStatus != null) {
                predicates.add(cb.equal(root.<LeadStatus>get("status"), parsedStatus));
            }
            if (parsedSource != null) {
                predicates.add(cb.equal(root.<LeadSource>get("source"), parsedSource));
            }
            if (normalizedQ != null && listingJoin != null) {
                String pattern = "%" + ListingService.escapeLikePattern(normalizedQ) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.<String>get("buyerName")), pattern, '\\'),
                        cb.like(cb.lower(root.<String>get("buyerEmail")), pattern, '\\'),
                        cb.like(cb.lower(listingJoin.<String>get("title")), pattern, '\\')
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<LeadEntity> resultPage = leadRepository.findAll(spec, pageable);
        List<LeadDto> items = resultPage.getContent().stream().map(this::toDto).toList();
        PaginationMeta pagination = new PaginationMeta(
                safePage,
                safePageSize,
                resultPage.getTotalElements(),
                resultPage.getTotalPages(),
                resultPage.hasNext()
        );
        return new LeadListResponse(items, pagination);
    }

    @Transactional
    public LeadDto createLead(CreateLeadRequest request) {
        List<ApiErrorDetail> errors = new ArrayList<>();

        LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);
        LocalDate preferredDate = parseDate(request.preferredDate(), errors);
        if (preferredDate != null && preferredDate.isBefore(todayUtc)) {
            errors.add(new ApiErrorDetail("preferredDate", "Tour date must be today or a future date."));
        }

        TourTimeSlot timeSlot = null;
        try {
            timeSlot = TourTimeSlot.valueOf(request.preferredTimeSlot().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            errors.add(new ApiErrorDetail("preferredTimeSlot", "Must be MORNING, AFTERNOON, or EVENING."));
        }

        LeadSource source = null;
        try {
            source = LeadSource.valueOf(request.source().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            errors.add(new ApiErrorDetail("source", "Unsupported lead source."));
        }

        if (!errors.isEmpty()) {
            throw ApiException.validation("One or more fields failed validation.", errors);
        }

        ListingEntity listing = listingService.findEntityOrThrow(request.listingId().trim());

        Instant now = Instant.now();
        LeadEntity entity = new LeadEntity();
        entity.setId("lead-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8));
        entity.setListing(listing);
        entity.setBuyerName(request.buyerName().trim());
        entity.setBuyerEmail(request.buyerEmail().trim().toLowerCase());
        entity.setBuyerPhone(normalizeOptional(request.buyerPhone()));
        entity.setPreferredDate(preferredDate);
        entity.setPreferredTimeSlot(timeSlot);
        entity.setMessage(normalizeOptional(request.message()));
        entity.setStatus(LeadStatus.NEW);
        entity.setSource(source);
        entity.setAiQueryUsed(normalizeOptional(request.aiQueryUsed()));
        entity.setCreatedAt(now);
        entity.setUpdatedAt(now);

        LeadEntity saved = leadRepository.save(entity);
        return toDto(saved);
    }

    @Transactional
    public LeadDto updateLead(String id, UpdateLeadRequest request) {
        if (request == null || (
                request.status() == null
                        && request.preferredDate() == null
                        && request.preferredTimeSlot() == null
                        && request.message() == null
        )) {
            throw ApiException.badRequest("At least one updatable field must be provided.");
        }

        LeadEntity entity = leadRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Lead with id '" + id + "' was not found."));

        List<ApiErrorDetail> errors = new ArrayList<>();

        if (request.status() != null) {
            try {
                entity.setStatus(LeadStatus.valueOf(request.status().trim().toUpperCase()));
            } catch (IllegalArgumentException ex) {
                errors.add(new ApiErrorDetail("status", "Must be NEW, CONTACTED, SCHEDULED, or CLOSED."));
            }
        }
        if (request.preferredDate() != null) {
            LocalDate parsed = parseDate(request.preferredDate(), errors);
            if (parsed != null) {
                LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);
                if (parsed.isBefore(todayUtc) && !parsed.equals(entity.getPreferredDate())) {
                    errors.add(new ApiErrorDetail("preferredDate", "Tour date must be today or a future date."));
                } else {
                    entity.setPreferredDate(parsed);
                }
            }
        }
        if (request.preferredTimeSlot() != null) {
            try {
                entity.setPreferredTimeSlot(TourTimeSlot.valueOf(request.preferredTimeSlot().trim().toUpperCase()));
            } catch (IllegalArgumentException ex) {
                errors.add(new ApiErrorDetail("preferredTimeSlot", "Must be MORNING, AFTERNOON, or EVENING."));
            }
        }
        if (request.message() != null) {
            entity.setMessage(normalizeOptional(request.message()));
        }

        if (!errors.isEmpty()) {
            throw ApiException.validation("One or more fields failed validation.", errors);
        }

        LeadEntity saved = leadRepository.save(entity);
        return toDto(saved);
    }

    public LeadDto toDto(LeadEntity e) {
        return new LeadDto(
                e.getId(),
                e.getListing().getId(),
                e.getListing().getTitle(),
                e.getBuyerName(),
                e.getBuyerEmail(),
                e.getBuyerPhone(),
                e.getPreferredDate().toString(),
                e.getPreferredTimeSlot().name(),
                e.getMessage(),
                e.getStatus().name(),
                e.getSource().name(),
                e.getAiQueryUsed(),
                e.getCreatedAt().toString(),
                e.getUpdatedAt().toString()
        );
    }

    private LocalDate parseDate(String raw, List<ApiErrorDetail> errors) {
        if (!StringUtils.hasText(raw)) {
            errors.add(new ApiErrorDetail("preferredDate", "Please provide a valid date (YYYY-MM-DD)."));
            return null;
        }
        try {
            return LocalDate.parse(raw.trim());
        } catch (DateTimeParseException ex) {
            errors.add(new ApiErrorDetail("preferredDate", "Please provide a valid date (YYYY-MM-DD)."));
            return null;
        }
    }

    private LeadStatus parseStatus(String raw, String field, boolean required) {
        if (!StringUtils.hasText(raw)) {
            if (required) {
                throw ApiException.badRequest(field + " is required.");
            }
            return null;
        }
        try {
            return LeadStatus.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Invalid " + field + " value: '" + raw + "'.",
                    List.of(new ApiErrorDetail(field, "Must be NEW, CONTACTED, SCHEDULED, or CLOSED.")));
        }
    }

    private LeadSource parseSource(String raw) {
        if (!StringUtils.hasText(raw)) return null;
        try {
            return LeadSource.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Invalid source value: '" + raw + "'.",
                    List.of(new ApiErrorDetail("source", "Unsupported lead source.")));
        }
    }

    private String normalizeOptional(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
