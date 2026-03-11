package com.trustsense.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.ArrayList;
import java.util.List;

@Document(collection = "sessions")
public class Session {

    @Id
    private String id;
    @Indexed
    private String userId;
    private String username;
    private SessionState state;
    private int trustScore;
    private List<Double> faceDescriptor;
    private BehaviorBaseline behaviorBaseline;
    private long createdAt;
    private long lastActivityAt;
    private String lockReason;

    public Session() {
        this.state = SessionState.ACTIVE;
        this.trustScore = 100;
        this.createdAt = System.currentTimeMillis();
        this.lastActivityAt = this.createdAt;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public SessionState getState() { return state; }
    public void setState(SessionState state) { this.state = state; }
    public int getTrustScore() { return trustScore; }
    public void setTrustScore(int trustScore) { this.trustScore = trustScore; }
    public List<Double> getFaceDescriptor() { return faceDescriptor; }
    public void setFaceDescriptor(List<Double> faceDescriptor) { this.faceDescriptor = faceDescriptor; }
    public BehaviorBaseline getBehaviorBaseline() { return behaviorBaseline; }
    public void setBehaviorBaseline(BehaviorBaseline behaviorBaseline) { this.behaviorBaseline = behaviorBaseline; }
    public long getCreatedAt() { return createdAt; }
    public void setCreatedAt(long createdAt) { this.createdAt = createdAt; }
    public long getLastActivityAt() { return lastActivityAt; }
    public void setLastActivityAt(long lastActivityAt) { this.lastActivityAt = lastActivityAt; }
    public String getLockReason() { return lockReason; }
    public void setLockReason(String lockReason) { this.lockReason = lockReason; }
}
