package com.trustsense.controllers;

import com.trustsense.models.dto.TrustScoreResponse;
import com.trustsense.models.dto.VerificationPayload;
import com.trustsense.services.TrustScoreService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/verify")
public class VerificationController {

    private final TrustScoreService trustScoreService;

    public VerificationController(TrustScoreService trustScoreService) {
        this.trustScoreService = trustScoreService;
    }

    @PostMapping
    public ResponseEntity<TrustScoreResponse> verify(Authentication auth, @RequestBody VerificationPayload payload) {
        String sessionId = (String) auth.getPrincipal();
        TrustScoreResponse response = trustScoreService.computeAndUpdate(sessionId, payload);
        return ResponseEntity.ok(response);
    }
}
