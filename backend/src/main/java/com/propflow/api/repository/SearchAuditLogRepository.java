package com.propflow.api.repository;

import com.propflow.api.entity.SearchAuditLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SearchAuditLogRepository extends JpaRepository<SearchAuditLogEntity, Long> {
}
