package com.trustsense.controllers;

import com.trustsense.models.dto.LoginRequest;
import com.trustsense.models.dto.LoginResponse;
import com.trustsense.services.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        LoginResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register(@RequestBody Map<String, Object> body) {
        String username = body.get("username") != null ? body.get("username").toString() : null;
        String password = body.get("password") != null ? body.get("password").toString() : null;
        if (username == null || password == null) {
            return ResponseEntity.badRequest().build();
        }
        boolean continuousVerificationEnabled = true;
        if (body.get("continuousVerificationEnabled") != null) {
            if (body.get("continuousVerificationEnabled") instanceof Boolean) {
                continuousVerificationEnabled = (Boolean) body.get("continuousVerificationEnabled");
            } else if (body.get("continuousVerificationEnabled") instanceof String) {
                continuousVerificationEnabled = Boolean.parseBoolean((String) body.get("continuousVerificationEnabled"));
            }
        }
        authService.register(username, password, continuousVerificationEnabled);
        return ResponseEntity.ok(Map.of("message", "User registered successfully"));
    }
}
