package com.trustsense.models.dto;

import com.trustsense.models.SessionState;

public class TrustScoreResponse {
    private int trustScore;
    private SessionState sessionState;
    private String alertMessage;
    private boolean requireReauth;
    private boolean sessionTerminated;

    public int getTrustScore() { return trustScore; }
    public void setTrustScore(int trustScore) { this.trustScore = trustScore; }
    public SessionState getSessionState() { return sessionState; }
    public void setSessionState(SessionState sessionState) { this.sessionState = sessionState; }
    public String getAlertMessage() { return alertMessage; }
    public void setAlertMessage(String alertMessage) { this.alertMessage = alertMessage; }
    public boolean isRequireReauth() { return requireReauth; }
    public void setRequireReauth(boolean requireReauth) { this.requireReauth = requireReauth; }
    public boolean isSessionTerminated() { return sessionTerminated; }
    public void setSessionTerminated(boolean sessionTerminated) { this.sessionTerminated = sessionTerminated; }
}
