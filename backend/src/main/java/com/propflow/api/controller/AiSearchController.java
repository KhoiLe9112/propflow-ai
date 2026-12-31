package com.propflow.api.controller;

import com.propflow.api.dto.ApiDtos.AIParseRequest;
import com.propflow.api.dto.ApiDtos.AIParseResultDto;
import com.propflow.api.security.AuthPrincipal;
import com.propflow.api.service.PropFlowAssistService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/search")
public class AiSearchController {

    private final PropFlowAssistService assistService;

    public AiSearchController(PropFlowAssistService assistService) {
        this.assistService = assistService;
    }

    @PostMapping("/ai-parse")
    public AIParseResultDto parseAiSearchQuery(
            @Valid @RequestBody AIParseRequest request,
            Authentication authentication
    ) {
        AuthPrincipal principal = (authentication != null && authentication.getPrincipal() instanceof AuthPrincipal p)
                ? p
                : null;
        return assistService.parseAiSearch(request, principal);
    }
}
