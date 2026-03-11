package com.trustsense.config;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleRuntime(RuntimeException ex) {
        String message = ex.getMessage();
        if (message != null && (message.contains("Invalid") || message.contains("not found"))) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", message));
        }
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", message != null ? message : "Error"));
    }
}
