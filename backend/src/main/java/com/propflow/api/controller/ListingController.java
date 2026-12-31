package com.propflow.api.controller;

import com.propflow.api.dto.ApiDtos.ListingDto;
import com.propflow.api.dto.ApiDtos.ListingListResponse;
import com.propflow.api.service.ListingService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/listings")
public class ListingController {

    private final ListingService listingService;

    public ListingController(ListingService listingService) {
        this.listingService = listingService;
    }

    @GetMapping
    public ListingListResponse listListings(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(required = false) Integer minBeds,
            @RequestParam(required = false) Double minBaths,
            @RequestParam(required = false) Integer minSqft,
            @RequestParam(required = false) List<String> propertyType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) List<String> amenities,
            @RequestParam(defaultValue = "featured") String sortBy,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "12") int pageSize
    ) {
        return listingService.listListings(
                q, city, minPrice, maxPrice, minBeds, minBaths, minSqft,
                propertyType, status, amenities, sortBy, page, pageSize
        );
    }

    @GetMapping("/{id}")
    public ListingDto getListingById(@PathVariable String id) {
        return listingService.getListingById(id);
    }
}
