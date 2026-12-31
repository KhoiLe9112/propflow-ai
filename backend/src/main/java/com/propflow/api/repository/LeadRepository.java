package com.propflow.api.repository;

import com.propflow.api.entity.LeadEntity;
import com.propflow.api.entity.LeadSource;
import com.propflow.api.entity.LeadStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface LeadRepository
        extends JpaRepository<LeadEntity, String>, JpaSpecificationExecutor<LeadEntity> {

    interface StatusCountProjection {
        LeadStatus getStatus();
        Long getCount();
    }

    interface SourceCountProjection {
        LeadSource getSource();
        Long getCount();
    }

    @Query("SELECT l.status AS status, COUNT(l) AS count FROM LeadEntity l GROUP BY l.status")
    List<StatusCountProjection> countByStatusGrouped();

    @Query("SELECT l.source AS source, COUNT(l) AS count FROM LeadEntity l GROUP BY l.source")
    List<SourceCountProjection> countBySourceGrouped();
}
