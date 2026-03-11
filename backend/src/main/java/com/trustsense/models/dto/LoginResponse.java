package com.trustsense.models.dto;

public class LoginResponse {
    private String sessionId;
    private String token;
    private String username;
    private boolean faceRegistered;
    private boolean continuousVerificationEnabled;

    public LoginResponse() {}

    public LoginResponse(String sessionId, String token, String username, boolean faceRegistered, boolean continuousVerificationEnabled) {
        this.sessionId = sessionId;
        this.token = token;
        this.username = username;
        this.faceRegistered = faceRegistered;
        this.continuousVerificationEnabled = continuousVerificationEnabled;
    }

    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }
    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public boolean isFaceRegistered() { return faceRegistered; }
    public void setFaceRegistered(boolean faceRegistered) { this.faceRegistered = faceRegistered; }
    public boolean isContinuousVerificationEnabled() { return continuousVerificationEnabled; }
    public void setContinuousVerificationEnabled(boolean continuousVerificationEnabled) { this.continuousVerificationEnabled = continuousVerificationEnabled; }
}
