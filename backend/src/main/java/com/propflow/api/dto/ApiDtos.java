package com.propflow.api.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.propflow.api.entity.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class ApiDtos {

    private ApiDtos() {}

    public record HealthResponse(
            String status,
            String version,
            String adapterMode,
            String database,
            String llmMode,
            String timestamp
    ) {}

    public record ApiErrorDetail(String field, String issue) {}

    public record ApiErrorPayload(
            String code,
            String message,
            int status,
            List<ApiErrorDetail> details,
            String requestId,
            String timestamp
    ) {}

    public record ApiErrorEnvelope(ApiErrorPayload error) {}

    public record PaginationMeta(
            int page,
            int pageSize,
            long totalItems,
            int totalPages,
            boolean hasNextPage
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required.")
            @Email(message = "Please enter a valid email address.")
            @Size(max = 160, message = "Email must be 160 characters or fewer.")
            String email,
            @NotBlank(message = "Password is required.")
            @Size(min = 1, max = 128, message = "Password must be between 1 and 128 characters.")
            String password
    ) {}

    public record UserProfileDto(
            String id,
            String email,
            String fullName,
            UserRole role,
            boolean isActive
    ) {}

    public record AuthLoginResponse(
            String accessToken,
            String tokenType,
            long expiresIn,
            UserProfileDto user
    ) {}

    public record CoordinatesDto(double lat, double lng) {}

    public record MapPositionDto(double xPercent, double yPercent) {}

    public record AgentSummaryDto(String name, String title, String email, String phone) {}

    public record ListingDto(
            String id,
            String title,
            String address,
            String city,
            String state,
            String zipCode,
            double price,
            int beds,
            double baths,
            int sqft,
            Integer lotSizeSqft,
            int yearBuilt,
            String propertyType,
            String status,
            double hoaFeeMonthly,
            double annualPropertyTax,
            double annualInsuranceEstimate,
            String description,
            List<String> amenities,
            List<String> images,
            CoordinatesDto coordinates,
            MapPositionDto mapPosition,
            AgentSummaryDto agent,
            String listedAt
    ) {}

    public record ListingListResponse(List<ListingDto> items, PaginationMeta pagination) {}

    public record AIParseRequest(
            @NotBlank(message = "Query is required.")
            @Size(max = 300, message = "Query must be 300 characters or fewer.")
            String query,
            java.util.Map<String, Object> context
    ) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ParsedFiltersDto(
            String q,
            String city,
            Double minPrice,
            Double maxPrice,
            Integer minBeds,
            Double minBaths,
            Integer minSqft,
            List<String> propertyTypes,
            List<String> amenities
    ) {}

    public record FilterChipDto(String key, String label, String value) {}

    public record AIParseResultDto(
            String originalQuery,
            ParsedFiltersDto parsedFilters,
            List<FilterChipDto> chips,
            double confidence,
            String parserMode,
            boolean fallbackUsed,
            String summary,
            List<String> warnings
    ) {}

    public record AssistChatRequest(
            @NotBlank(message = "Message is required.")
            @Size(max = 500, message = "Message must be 500 characters or fewer.")
            String message,
            String activeListingId
    ) {}

    public record AssistChatResponse(
            String intent,
            String reply,
            AIParseResultDto parsed,
            boolean openTourForm,
            String suggestedListingId,
            String parserMode
    ) {}

    public record LeadDto(
            String id,
            String listingId,
            String listingTitle,
            String buyerName,
            String buyerEmail,
            String buyerPhone,
            String preferredDate,
            String preferredTimeSlot,
            String message,
            String status,
            String source,
            String aiQueryUsed,
            String createdAt,
            String updatedAt
    ) {}

    public record LeadListResponse(List<LeadDto> items, PaginationMeta pagination) {}

    public record CreateLeadRequest(
            @NotBlank(message = "Listing ID is required.")
            String listingId,
            @NotBlank(message = "Full name is required.")
            @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters.")
            String buyerName,
            @NotBlank(message = "Email is required.")
            @Email(message = "Please enter a valid email address.")
            @Size(max = 160, message = "Email must be 160 characters or fewer.")
            String buyerEmail,
            @Size(max = 30, message = "Phone number must be 30 characters or fewer.")
            String buyerPhone,
            @NotBlank(message = "Preferred tour date is required.")
            String preferredDate,
            @NotBlank(message = "Preferred time slot is required.")
            String preferredTimeSlot,
            @Size(max = 1000, message = "Message must be 1000 characters or fewer.")
            String message,
            @NotBlank(message = "Lead source is required.")
            String source,
            @Size(max = 300, message = "AI query must be 300 characters or fewer.")
            String aiQueryUsed
    ) {}

    public record UpdateLeadRequest(
            String status,
            String preferredDate,
            String preferredTimeSlot,
            @Size(max = 1000, message = "Message must be 1000 characters or fewer.")
            String message
    ) {}

    public record PipelineBreakdownItemDto(String status, long count, double percentage) {}

    public record SourceBreakdownItemDto(String source, long count, double percentage) {}

    public record DashboardStatsDto(
            long totalLeads,
            long newLeads,
            long contactedLeads,
            long scheduledLeads,
            long closedLeads,
            double conversionRate,
            List<PipelineBreakdownItemDto> pipelineBreakdown,
            List<SourceBreakdownItemDto> sourceBreakdown,
            String generatedAt
    ) {}
}
