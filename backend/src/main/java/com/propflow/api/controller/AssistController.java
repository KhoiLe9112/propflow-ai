package com.propflow.api.controller;

import com.propflow.api.dto.ApiDtos.AssistChatRequest;
import com.propflow.api.dto.ApiDtos.AssistChatResponse;
import com.propflow.api.security.AuthPrincipal;
import com.propflow.api.service.PropFlowAssistService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/assist")
public class AssistController {

    private final PropFlowAssistService assistService;

    public AssistController(PropFlowAssistService assistService) {
        this.assistService = assistService;
    }

    @PostMapping("/chat")
    public AssistChatResponse chat(
            @Valid @RequestBody AssistChatRequest request,
            Authentication authentication
    ) {
        AuthPrincipal principal = (authentication != null && authentication.getPrincipal() instanceof AuthPrincipal p)
                ? p
                : null;
        return assistService.chat(request, principal);
    }
}
