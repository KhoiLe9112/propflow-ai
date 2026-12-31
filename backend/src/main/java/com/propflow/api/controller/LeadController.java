package com.propflow.api.controller;

import com.propflow.api.dto.ApiDtos.CreateLeadRequest;
import com.propflow.api.dto.ApiDtos.LeadDto;
import com.propflow.api.dto.ApiDtos.LeadListResponse;
import com.propflow.api.dto.ApiDtos.UpdateLeadRequest;
import com.propflow.api.service.LeadService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/leads")
public class LeadController {

    private final LeadService leadService;

    public LeadController(LeadService leadService) {
        this.leadService = leadService;
    }

    @GetMapping
    public LeadListResponse listLeads(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String source,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "25") int pageSize
    ) {
        return leadService.listLeads(status, source, q, page, pageSize);
    }

    @PostMapping
    public ResponseEntity<LeadDto> createLead(@Valid @RequestBody CreateLeadRequest request) {
        LeadDto created = leadService.createLead(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{id}")
    public LeadDto updateLead(
            @PathVariable String id,
            @Valid @RequestBody UpdateLeadRequest request
    ) {
        return leadService.updateLead(id, request);
    }
}
