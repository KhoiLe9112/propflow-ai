package com.propflow.api.service;

import com.propflow.api.dto.ApiDtos.DashboardStatsDto;
import com.propflow.api.dto.ApiDtos.PipelineBreakdownItemDto;
import com.propflow.api.dto.ApiDtos.SourceBreakdownItemDto;
import com.propflow.api.entity.LeadSource;
import com.propflow.api.entity.LeadStatus;
import com.propflow.api.repository.LeadRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private final LeadRepository leadRepository;

    public DashboardService(LeadRepository leadRepository) {
        this.leadRepository = leadRepository;
    }

    @Transactional(readOnly = true)
    public DashboardStatsDto getDashboardStats() {
        Map<LeadStatus, Long> statusCounts = new EnumMap<>(LeadStatus.class);
        for (LeadStatus status : LeadStatus.values()) {
            statusCounts.put(status, 0L);
        }

        Map<LeadSource, Long> sourceCounts = new EnumMap<>(LeadSource.class);
        for (LeadSource source : LeadSource.values()) {
            sourceCounts.put(source, 0L);
        }

        long total = 0L;
        for (LeadRepository.StatusCountProjection row : leadRepository.countByStatusGrouped()) {
            if (row.getStatus() != null && row.getCount() != null) {
                statusCounts.put(row.getStatus(), row.getCount());
                total += row.getCount();
            }
        }
        for (LeadRepository.SourceCountProjection row : leadRepository.countBySourceGrouped()) {
            if (row.getSource() != null && row.getCount() != null) {
                sourceCounts.put(row.getSource(), row.getCount());
            }
        }

        final long totalLeads = total;
        long newLeads = statusCounts.get(LeadStatus.NEW);
        long contactedLeads = statusCounts.get(LeadStatus.CONTACTED);
        long scheduledLeads = statusCounts.get(LeadStatus.SCHEDULED);
        long closedLeads = statusCounts.get(LeadStatus.CLOSED);
        double conversionRate = totalLeads == 0 ? 0.0 : roundOneDecimal(((scheduledLeads + closedLeads) * 100.0) / totalLeads);

        List<PipelineBreakdownItemDto> pipeline = Arrays.stream(LeadStatus.values())
                .map(s -> new PipelineBreakdownItemDto(
                        s.name(),
                        statusCounts.get(s),
                        totalLeads == 0 ? 0.0 : roundOneDecimal((statusCounts.get(s) * 100.0) / totalLeads)
                ))
                .toList();

        List<SourceBreakdownItemDto> sources = Arrays.stream(LeadSource.values())
                .map(s -> new SourceBreakdownItemDto(
                        s.name(),
                        sourceCounts.get(s),
                        totalLeads == 0 ? 0.0 : roundOneDecimal((sourceCounts.get(s) * 100.0) / totalLeads)
                ))
                .toList();

        return new DashboardStatsDto(
                totalLeads,
                newLeads,
                contactedLeads,
                scheduledLeads,
                closedLeads,
                conversionRate,
                pipeline,
                sources,
                Instant.now().toString()
        );
    }

    private double roundOneDecimal(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
