package com.trustsense.models.dto;

import java.util.List;

public class VerificationPayload {
    private List<Double> faceDescriptor;       // current frame descriptor
    private boolean faceDetected;
    private boolean multipleFacesDetected;
    private Double faceMatchDistance;          // lower = better match
    private Double typingSpeedWpm;
    private List<Double> recentKeyIntervalsMs;
    private Double mouseVelocity;
    private List<Double> recentMouseVelocities;
    private boolean userPresenceDetected;
    private Boolean livenessDetected;      // blink or live face detected
    private Double faceQualityScore;        // 0-1, higher = better quality
    private Integer verificationIntervalMs; // client's current adaptive interval
    private Boolean deviceDetected;        // phone or external device in front of camera (e.g. from object detection)

    public List<Double> getFaceDescriptor() { return faceDescriptor; }
    public void setFaceDescriptor(List<Double> faceDescriptor) { this.faceDescriptor = faceDescriptor; }
    public boolean isFaceDetected() { return faceDetected; }
    public void setFaceDetected(boolean faceDetected) { this.faceDetected = faceDetected; }
    public boolean isMultipleFacesDetected() { return multipleFacesDetected; }
    public void setMultipleFacesDetected(boolean multipleFacesDetected) { this.multipleFacesDetected = multipleFacesDetected; }
    public Double getFaceMatchDistance() { return faceMatchDistance; }
    public void setFaceMatchDistance(Double faceMatchDistance) { this.faceMatchDistance = faceMatchDistance; }
    public Double getTypingSpeedWpm() { return typingSpeedWpm; }
    public void setTypingSpeedWpm(Double typingSpeedWpm) { this.typingSpeedWpm = typingSpeedWpm; }
    public List<Double> getRecentKeyIntervalsMs() { return recentKeyIntervalsMs; }
    public void setRecentKeyIntervalsMs(List<Double> recentKeyIntervalsMs) { this.recentKeyIntervalsMs = recentKeyIntervalsMs; }
    public Double getMouseVelocity() { return mouseVelocity; }
    public void setMouseVelocity(Double mouseVelocity) { this.mouseVelocity = mouseVelocity; }
    public List<Double> getRecentMouseVelocities() { return recentMouseVelocities; }
    public void setRecentMouseVelocities(List<Double> recentMouseVelocities) { this.recentMouseVelocities = recentMouseVelocities; }
    public boolean isUserPresenceDetected() { return userPresenceDetected; }
    public void setUserPresenceDetected(boolean userPresenceDetected) { this.userPresenceDetected = userPresenceDetected; }
    public Boolean getLivenessDetected() { return livenessDetected; }
    public void setLivenessDetected(Boolean livenessDetected) { this.livenessDetected = livenessDetected; }
    public Double getFaceQualityScore() { return faceQualityScore; }
    public void setFaceQualityScore(Double faceQualityScore) { this.faceQualityScore = faceQualityScore; }
    public Integer getVerificationIntervalMs() { return verificationIntervalMs; }
    public void setVerificationIntervalMs(Integer verificationIntervalMs) { this.verificationIntervalMs = verificationIntervalMs; }
    public Boolean getDeviceDetected() { return deviceDetected; }
    public void setDeviceDetected(Boolean deviceDetected) { this.deviceDetected = deviceDetected; }
}
