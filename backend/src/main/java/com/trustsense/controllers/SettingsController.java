package com.trustsense.controllers;

import com.trustsense.models.User;
import com.trustsense.repositories.UserRepository;
import com.trustsense.services.SessionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/settings")
public class SettingsController {

    private final SessionService sessionService;
    private final UserRepository userRepository;

    public SettingsController(SessionService sessionService, UserRepository userRepository) {
        this.sessionService = sessionService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getSettings(Authentication auth) {
        String sessionId = (String) auth.getPrincipal();
        var session = sessionService.getSession(sessionId);
        User user = userRepository.findById(session.getUserId()).orElseThrow(() -> new RuntimeException("User not found"));
        return ResponseEntity.ok(Map.of(
                "continuousVerificationEnabled", user.isContinuousVerificationEnabled()
        ));
    }

    @PutMapping
    public ResponseEntity<Map<String, String>> updateSettings(Authentication auth, @RequestBody(required = false) Map<String, Object> body) {
        if (auth == null || auth.getPrincipal() == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Not authenticated"));
        }
        String sessionId = (String) auth.getPrincipal();
        var session = sessionService.getSession(sessionId);
        String userId = session.getUserId();
        if (userId == null || userId.isBlank()) {
            return ResponseEntity.status(400).body(Map.of("message", "Session has no user. Please sign in again."));
        }
        User user = userRepository.findById(userId).orElseThrow(() -> new RuntimeException("User not found. Please sign in again."));
        if (body != null && body.containsKey("continuousVerificationEnabled")) {
            Object val = body.get("continuousVerificationEnabled");
            boolean value = val instanceof Boolean ? (Boolean) val : Boolean.parseBoolean(String.valueOf(val));
            user.setContinuousVerificationEnabled(value);
            user.setUpdatedAt(System.currentTimeMillis());
            userRepository.save(user);
        }
        return ResponseEntity.ok(Map.of("message", "Settings updated"));
    }
}
