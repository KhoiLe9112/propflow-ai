package com.propflow.api.service;

import com.propflow.api.dto.ApiDtos.AgentSummaryDto;
import com.propflow.api.dto.ApiDtos.ApiErrorDetail;
import com.propflow.api.dto.ApiDtos.CoordinatesDto;
import com.propflow.api.dto.ApiDtos.ListingDto;
import com.propflow.api.dto.ApiDtos.ListingListResponse;
import com.propflow.api.dto.ApiDtos.MapPositionDto;
import com.propflow.api.dto.ApiDtos.PaginationMeta;
import com.propflow.api.entity.ListingEntity;
import com.propflow.api.entity.ListingStatus;
import com.propflow.api.entity.PropertyType;
import com.propflow.api.exception.ApiException;
import com.propflow.api.repository.ListingRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class ListingService {

    public static final double MAX_PRICE_LIMIT = 1_000_000_000.0;
    public static final double MAX_BATHS_LIMIT = 50.0;
    public static final int MAX_QUERY_LENGTH = 120;
    public static final int MAX_CITY_LENGTH = 80;
    public static final int MAX_PROPERTY_TYPES = 10;
    public static final int MAX_AMENITIES = 10;
    public static final int MAX_AMENITY_LENGTH = 40;
    public static final int MAX_PAGE = 1000;

    private final ListingRepository listingRepository;

    public ListingService(ListingRepository listingRepository) {
        this.listingRepository = listingRepository;
    }

    public static String escapeLikePattern(String raw) {
        if (raw == null) {
            return "";
        }
        return raw.replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }

    @Transactional(readOnly = true)
    public ListingListResponse listListings(
            String q,
            String city,
            Double minPrice,
            Double maxPrice,
            Integer minBeds,
            Double minBaths,
            Integer minSqft,
            List<String> propertyTypes,
            String status,
            List<String> amenities,
            String sortBy,
            int page,
            int pageSize
    ) {
        validateFiniteRange("minPrice", minPrice, MAX_PRICE_LIMIT);
        validateFiniteRange("maxPrice", maxPrice, MAX_PRICE_LIMIT);
        validateFiniteRange("minBaths", minBaths, MAX_BATHS_LIMIT);

        if (minBeds != null && minBeds < 0) {
            throw ApiException.badRequest("minBeds must be greater than or equal to 0.",
                    List.of(new ApiErrorDetail("minBeds", "Must be non-negative.")));
        }
        if (minSqft != null && minSqft < 0) {
            throw ApiException.badRequest("minSqft must be greater than or equal to 0.",
                    List.of(new ApiErrorDetail("minSqft", "Must be non-negative.")));
        }
        if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
            throw ApiException.badRequest("minPrice must be less than or equal to maxPrice.",
                    List.of(new ApiErrorDetail("minPrice", "Cannot exceed maxPrice (" + maxPrice.longValue() + ").")));
        }

        int safePage = Math.min(MAX_PAGE, Math.max(1, page));
        int safePageSize = Math.min(50, Math.max(1, pageSize));

        List<PropertyType> parsedTypes = parsePropertyTypes(propertyTypes);
        ListingStatus parsedStatus = parseListingStatus(status);
        List<String> sanitizedAmenities = sanitizeAmenities(amenities);
        Sort sort = resolveSort(sortBy);
        Pageable pageable = PageRequest.of(safePage - 1, safePageSize, sort);

        final String normalizedQ = StringUtils.hasText(q)
                ? truncate(q.trim(), MAX_QUERY_LENGTH).toLowerCase(Locale.ROOT)
                : null;
        final String normalizedCity = StringUtils.hasText(city)
                ? truncate(city.trim(), MAX_CITY_LENGTH).toLowerCase(Locale.ROOT)
                : null;

        Specification<ListingEntity> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (normalizedQ != null) {
                String pattern = "%" + escapeLikePattern(normalizedQ) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.<String>get("title")), pattern, '\\'),
                        cb.like(cb.lower(root.<String>get("address")), pattern, '\\'),
                        cb.like(cb.lower(root.<String>get("city")), pattern, '\\'),
                        cb.like(cb.lower(root.<String>get("description")), pattern, '\\')
                ));
            }

            if (normalizedCity != null) {
                predicates.add(cb.equal(cb.lower(root.<String>get("city")), normalizedCity));
            }

            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<BigDecimal>get("price"), BigDecimal.valueOf(minPrice)));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.<BigDecimal>get("price"), BigDecimal.valueOf(maxPrice)));
            }
            if (minBeds != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<Integer>get("beds"), minBeds));
            }
            if (minBaths != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<BigDecimal>get("baths"), BigDecimal.valueOf(minBaths)));
            }
            if (minSqft != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<Integer>get("sqft"), minSqft));
            }
            if (!parsedTypes.isEmpty()) {
                predicates.add(root.<PropertyType>get("propertyType").in(parsedTypes));
            }
            if (parsedStatus != null) {
                predicates.add(cb.equal(root.<ListingStatus>get("status"), parsedStatus));
            }
            if (!sanitizedAmenities.isEmpty()) {
                for (String code : sanitizedAmenities) {
                    predicates.add(cb.isTrue(cb.function(
                            "jsonb_exists",
                            Boolean.class,
                            root.get("amenities"),
                            cb.literal(code)
                    )));
                }
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<ListingEntity> resultPage = listingRepository.findAll(spec, pageable);
        List<ListingDto> items = resultPage.getContent().stream().map(this::toDto).toList();
        PaginationMeta pagination = new PaginationMeta(
                safePage,
                safePageSize,
                resultPage.getTotalElements(),
                resultPage.getTotalPages(),
                resultPage.hasNext()
        );
        return new ListingListResponse(items, pagination);
    }

    @Transactional(readOnly = true)
    public ListingDto getListingById(String id) {
        return toDto(findEntityOrThrow(id));
    }

    @Transactional(readOnly = true)
    public ListingEntity findEntityOrThrow(String id) {
        return listingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Listing with id '" + id + "' was not found."));
    }

    @Transactional(readOnly = true)
    public List<ListingEntity> findCityPeers(String city) {
        List<ListingEntity> peers = listingRepository.findByCityIgnoreCaseAndSqftGreaterThan(city, 0);
        if (peers.size() > 1) {
            return peers;
        }
        return listingRepository.findAll().stream().filter(l -> l.getSqft() > 0).toList();
    }

    public ListingDto toDto(ListingEntity e) {
        return new ListingDto(
                e.getId(),
                e.getTitle(),
                e.getAddress(),
                e.getCity(),
                e.getState() == null ? "" : e.getState().trim(),
                e.getZipCode() == null ? "" : e.getZipCode().trim(),
                e.getPrice().doubleValue(),
                e.getBeds(),
                e.getBaths().doubleValue(),
                e.getSqft(),
                e.getLotSizeSqft(),
                e.getYearBuilt(),
                e.getPropertyType().name(),
                e.getStatus().name(),
                e.getHoaFeeMonthly().doubleValue(),
                e.getAnnualPropertyTax().doubleValue(),
                e.getAnnualInsuranceEstimate().doubleValue(),
                e.getDescription(),
                e.getAmenities() == null ? List.of() : List.copyOf(e.getAmenities()),
                e.getImages() == null ? List.of() : List.copyOf(e.getImages()),
                new CoordinatesDto(e.getLat(), e.getLng()),
                new MapPositionDto(e.getMapXPercent(), e.getMapYPercent()),
                new AgentSummaryDto(e.getAgentName(), e.getAgentTitle(), e.getAgentEmail(), e.getAgentPhone()),
                e.getListedAt().toString()
        );
    }

    private void validateFiniteRange(String field, Double value, double maxLimit) {
        if (value == null) return;
        if (!Double.isFinite(value)) {
            throw ApiException.badRequest(field + " must be a finite number.",
                    List.of(new ApiErrorDetail(field, "Must be a valid finite number.")));
        }
        if (value < 0) {
            throw ApiException.badRequest(field + " must be greater than or equal to 0.",
                    List.of(new ApiErrorDetail(field, "Must be non-negative.")));
        }
        if (value > maxLimit) {
            throw ApiException.badRequest(field + " exceeds maximum allowed value.",
                    List.of(new ApiErrorDetail(field, "Must not exceed " + (long) maxLimit + ".")));
        }
    }

    private List<String> sanitizeAmenities(List<String> raw) {
        if (raw == null || raw.isEmpty()) return List.of();
        if (raw.size() > MAX_AMENITIES) {
            throw ApiException.badRequest("Too many amenity filters (max " + MAX_AMENITIES + ").",
                    List.of(new ApiErrorDetail("amenities", "Maximum " + MAX_AMENITIES + " amenities allowed.")));
        }
        List<String> out = new ArrayList<>();
        for (String item : raw) {
            if (!StringUtils.hasText(item)) continue;
            String code = item.trim().toLowerCase(Locale.ROOT);
            if (code.length() > MAX_AMENITY_LENGTH) {
                throw ApiException.badRequest("Amenity filter exceeds maximum length of " + MAX_AMENITY_LENGTH + " characters.",
                        List.of(new ApiErrorDetail("amenities", "Each amenity must be " + MAX_AMENITY_LENGTH + " characters or fewer.")));
            }
            out.add(code);
        }
        return out;
    }

    private String truncate(String value, int maxLength) {
        return value.length() <= maxLength ? value : value.substring(0, maxLength);
    }

    private List<PropertyType> parsePropertyTypes(List<String> raw) {
        if (raw == null || raw.isEmpty()) return List.of();
        if (raw.size() > MAX_PROPERTY_TYPES) {
            throw ApiException.badRequest("Too many propertyType filters (max " + MAX_PROPERTY_TYPES + ").",
                    List.of(new ApiErrorDetail("propertyType", "Maximum " + MAX_PROPERTY_TYPES + " values allowed.")));
        }
        List<PropertyType> out = new ArrayList<>();
        for (String item : raw) {
            if (!StringUtils.hasText(item)) continue;
            try {
                out.add(PropertyType.valueOf(item.trim().toUpperCase(Locale.ROOT)));
            } catch (IllegalArgumentException ex) {
                throw ApiException.badRequest("Invalid propertyType value: '" + item + "'.",
                        List.of(new ApiErrorDetail("propertyType", "Unsupported property type.")));
            }
        }
        return out;
    }

    private ListingStatus parseListingStatus(String raw) {
        if (!StringUtils.hasText(raw)) return null;
        try {
            return ListingStatus.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Invalid status value: '" + raw + "'.",
                    List.of(new ApiErrorDetail("status", "Unsupported listing status.")));
        }
    }

    private Sort resolveSort(String sortBy) {
        if (!StringUtils.hasText(sortBy)) {
            return Sort.by(Sort.Order.desc("listedAt"), Sort.Order.asc("id"));
        }
        return switch (sortBy.trim().toLowerCase()) {
            case "price_asc" -> Sort.by(Sort.Order.asc("price"), Sort.Order.asc("id"));
            case "price_desc" -> Sort.by(Sort.Order.desc("price"), Sort.Order.asc("id"));
            case "newest" -> Sort.by(Sort.Order.desc("listedAt"), Sort.Order.asc("id"));
            case "beds_desc" -> Sort.by(Sort.Order.desc("beds"), Sort.Order.desc("price"));
            case "sqft_desc" -> Sort.by(Sort.Order.desc("sqft"), Sort.Order.desc("price"));
            case "featured" -> Sort.by(Sort.Order.desc("listedAt"), Sort.Order.asc("id"));
            default -> throw ApiException.badRequest("Invalid sortBy value: '" + sortBy + "'.",
                    List.of(new ApiErrorDetail("sortBy", "Unsupported sort order.")));
        };
    }
}
