package com.propflow.api.service;

import com.propflow.api.dto.ApiDtos.ListingListResponse;
import com.propflow.api.exception.ApiException;
import com.propflow.api.repository.ListingRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ListingServiceTest {

    @Mock
    private ListingRepository listingRepository;

    private ListingService listingService;

    @BeforeEach
    void setUp() {
        listingService = new ListingService(listingRepository);
    }

    @Test
    void rejectsNonFiniteNumericFiltersWith400() {
        ApiException nanMin = assertThrows(ApiException.class, () ->
                listingService.listListings(null, null, Double.NaN, null, null, null, null, null, null, null, "featured", 1, 12));
        assertEquals(HttpStatus.BAD_REQUEST, nanMin.getStatus());

        ApiException infMax = assertThrows(ApiException.class, () ->
                listingService.listListings(null, null, null, Double.POSITIVE_INFINITY, null, null, null, null, null, null, "featured", 1, 12));
        assertEquals(HttpStatus.BAD_REQUEST, infMax.getStatus());

        ApiException nanBaths = assertThrows(ApiException.class, () ->
                listingService.listListings(null, null, null, null, null, Double.NaN, null, null, null, null, "featured", 1, 12));
        assertEquals(HttpStatus.BAD_REQUEST, nanBaths.getStatus());
    }

    @Test
    void rejectsInvertedPriceRangeAndExcessiveAmenities() {
        ApiException inverted = assertThrows(ApiException.class, () ->
                listingService.listListings(null, null, 800_000.0, 500_000.0, null, null, null, null, null, null, "featured", 1, 12));
        assertEquals(HttpStatus.BAD_REQUEST, inverted.getStatus());

        List<String> tooManyAmenities = IntStream.range(0, 11).mapToObj(i -> "amenity_" + i).toList();
        ApiException amenityCountEx = assertThrows(ApiException.class, () ->
                listingService.listListings(null, null, null, null, null, null, null, null, null, tooManyAmenities, "featured", 1, 12));
        assertEquals(HttpStatus.BAD_REQUEST, amenityCountEx.getStatus());

        ApiException amenityLengthEx = assertThrows(ApiException.class, () ->
                listingService.listListings(null, null, null, null, null, null, null, null, null, List.of("a".repeat(41)), "featured", 1, 12));
        assertEquals(HttpStatus.BAD_REQUEST, amenityLengthEx.getStatus());
    }

    @Test
    void escapesSqlLikeWildcardsSafely() {
        assertEquals("100\\%\\_test\\\\home", ListingService.escapeLikePattern("100%_test\\home"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void queriesSafelyWithWildcardSearchAndClampedPagination() {
        when(listingRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(Page.empty());

        ListingListResponse res = listingService.listListings(
                "%%%___" + "x".repeat(200),
                "Austin",
                100_000.0,
                900_000.0,
                2,
                1.5,
                1000,
                List.of("SINGLE_FAMILY"),
                "FOR_SALE",
                List.of("backyard"),
                "featured",
                5000,
                200
        );

        assertEquals(ListingService.MAX_PAGE, res.pagination().page());
        assertEquals(50, res.pagination().pageSize());
        verify(listingRepository).findAll(any(Specification.class), any(Pageable.class));
    }
}
