package com.trustsense.controllers;

import com.trustsense.models.Session;
import com.trustsense.models.dto.FaceRegistrationRequest;
import com.trustsense.services.SessionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/session")
public class SessionController {

    private final SessionService sessionService;

    public SessionController(SessionService sessionService) {
        this.sessionService = sessionService;
    }

    @GetMapping("/me")
    public ResponseEntity<Session> getSession(Authentication auth) {
        String sessionId = (String) auth.getPrincipal();
        Session session = sessionService.getSession(sessionId);
        return ResponseEntity.ok(session);
    }

    @PostMapping("/face/register")
    public ResponseEntity<Map<String, String>> registerFace(Authentication auth,
                                                            @RequestBody FaceRegistrationRequest request) {
        String sessionId = (String) auth.getPrincipal();
        sessionService.registerFace(sessionId, request);
        return ResponseEntity.ok(Map.of("message", "Face registered"));
    }

    @PostMapping("/behavior")
    public ResponseEntity<Map<String, String>> updateBehavior(Authentication auth,
                                                               @RequestBody Map<String, Object> body) {
        String sessionId = (String) auth.getPrincipal();
        Double typingWpm = body.get("typingSpeedWpm") != null ?
                ((Number) body.get("typingSpeedWpm")).doubleValue() : null;
        @SuppressWarnings("unchecked")
        List<Double> keyIntervals = body.get("recentKeyIntervalsMs") != null ?
                (List<Double>) body.get("recentKeyIntervalsMs") : null;
        Double mouseVelocity = body.get("mouseVelocity") != null ?
                ((Number) body.get("mouseVelocity")).doubleValue() : null;
        @SuppressWarnings("unchecked")
        List<Double> mouseVelocities = body.get("recentMouseVelocities") != null ?
                (List<Double>) body.get("recentMouseVelocities") : null;
        sessionService.updateBehaviorBaseline(sessionId, typingWpm, keyIntervals, mouseVelocity, mouseVelocities);
        return ResponseEntity.ok(Map.of("message", "Behavior updated"));
    }

    @PostMapping("/unlock")
    public ResponseEntity<Map<String, String>> unlock(Authentication auth) {
        String sessionId = (String) auth.getPrincipal();
        sessionService.unlockSession(sessionId, null);
        return ResponseEntity.ok(Map.of("message", "Session unlocked"));
    }
}
