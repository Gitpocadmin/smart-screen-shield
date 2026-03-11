package com.trustsense.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.ArrayList;
import java.util.List;

@Document(collection = "users")
public class User {

    @Id
    private String id;
    @Indexed(unique = true)
    private String username;
    private String passwordHash;
    private List<Double> faceDescriptor;  // Stored for session; can be baseline for registered users
    private Boolean continuousVerificationEnabled = Boolean.TRUE;  // user preference: enable/disable monitoring
    private long createdAt;
    private long updatedAt;

    public User() {
        this.createdAt = System.currentTimeMillis();
        this.updatedAt = this.createdAt;
    }

    public User(String username, String passwordHash) {
        this();
        this.username = username;
        this.passwordHash = passwordHash;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public List<Double> getFaceDescriptor() { return faceDescriptor; }
    public void setFaceDescriptor(List<Double> faceDescriptor) { this.faceDescriptor = faceDescriptor; }
    public boolean isContinuousVerificationEnabled() { return continuousVerificationEnabled == null || continuousVerificationEnabled; }
    public void setContinuousVerificationEnabled(boolean continuousVerificationEnabled) { this.continuousVerificationEnabled = continuousVerificationEnabled; }
    public long getCreatedAt() { return createdAt; }
    public void setCreatedAt(long createdAt) { this.createdAt = createdAt; }
    public long getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(long updatedAt) { this.updatedAt = updatedAt; }
}
