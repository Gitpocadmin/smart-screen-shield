package com.trustsense.models;

import java.util.ArrayList;
import java.util.List;

/**
 * Baseline behavioral profile for the session (typing rhythm, mouse patterns).
 * Updated gradually as user interacts; used for comparison.
 */
public class BehaviorBaseline {

    private double avgTypingSpeedWpm;
    private double avgKeyIntervalMs;
    private List<Double> recentKeyIntervals;
    private double avgMouseVelocity;
    private List<Double> recentMouseVelocities;
    private int sampleCount;

    public BehaviorBaseline() {
        this.recentKeyIntervals = new ArrayList<>();
        this.recentMouseVelocities = new ArrayList<>();
        this.sampleCount = 0;
    }

    public double getAvgTypingSpeedWpm() { return avgTypingSpeedWpm; }
    public void setAvgTypingSpeedWpm(double avgTypingSpeedWpm) { this.avgTypingSpeedWpm = avgTypingSpeedWpm; }
    public double getAvgKeyIntervalMs() { return avgKeyIntervalMs; }
    public void setAvgKeyIntervalMs(double avgKeyIntervalMs) { this.avgKeyIntervalMs = avgKeyIntervalMs; }
    public List<Double> getRecentKeyIntervals() { return recentKeyIntervals; }
    public void setRecentKeyIntervals(List<Double> recentKeyIntervals) { this.recentKeyIntervals = recentKeyIntervals; }
    public double getAvgMouseVelocity() { return avgMouseVelocity; }
    public void setAvgMouseVelocity(double avgMouseVelocity) { this.avgMouseVelocity = avgMouseVelocity; }
    public List<Double> getRecentMouseVelocities() { return recentMouseVelocities; }
    public void setRecentMouseVelocities(List<Double> recentMouseVelocities) { this.recentMouseVelocities = recentMouseVelocities; }
    public int getSampleCount() { return sampleCount; }
    public void setSampleCount(int sampleCount) { this.sampleCount = sampleCount; }
}
