package com.propflow.api.repository;

import com.propflow.api.entity.ListingEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface ListingRepository
        extends JpaRepository<ListingEntity, String>, JpaSpecificationExecutor<ListingEntity> {
    List<ListingEntity> findByCityIgnoreCaseAndSqftGreaterThan(String city, int minSqft);
    Optional<ListingEntity> findFirstByOrderByListedAtDescIdAsc();
}
