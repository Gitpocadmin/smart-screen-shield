package com.trustsense.services;

import com.trustsense.models.BehaviorBaseline;
import com.trustsense.models.Session;
import com.trustsense.models.SessionState;
import com.trustsense.models.dto.TrustScoreResponse;
import com.trustsense.models.dto.VerificationPayload;
import com.trustsense.repositories.SessionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TrustScoreService {

    private final SessionRepository sessionRepository;
    private final SessionService sessionService;

    @Value("${trustsense.lock-threshold:50}")
    private int lockThreshold;
    @Value("${trustsense.terminate-threshold:30}")
    private int terminateThreshold;
    @Value("${trustsense.face-weight:40}")
    private int faceWeight;
    @Value("${trustsense.typing-weight:20}")
    private int typingWeight;
    @Value("${trustsense.mouse-weight:20}")
    private int mouseWeight;
    @Value("${trustsense.presence-weight:20}")
    private int presenceWeight;

    private static final double FACE_MATCH_THRESHOLD = 0.6;
    private static final double TYPING_TOLERANCE = 0.5;
    private static final double MOUSE_TOLERANCE = 0.6;

    public TrustScoreService(SessionRepository sessionRepository, SessionService sessionService) {
        this.sessionRepository = sessionRepository;
        this.sessionService = sessionService;
    }

    public TrustScoreResponse computeAndUpdate(String sessionId, VerificationPayload payload) {
        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));

        if (session.getState() == SessionState.TERMINATED) {
            TrustScoreResponse r = new TrustScoreResponse();
            r.setTrustScore(0);
            r.setSessionState(SessionState.TERMINATED);
            r.setSessionTerminated(true);
            r.setRequireReauth(true);
            return r;
        }

        int score = 0;
        String alert = null;

        // Face
        List<Double> storedDescriptor = session.getFaceDescriptor();
        boolean faceMatch = false;
        if (payload.isFaceDetected()) {
            if (payload.isMultipleFacesDetected()) {
                score -= 20;
                alert = "Multiple faces detected";
            } else if (storedDescriptor != null && !storedDescriptor.isEmpty() && payload.getFaceMatchDistance() != null) {
                if (payload.getFaceMatchDistance() <= FACE_MATCH_THRESHOLD) {
                    score += faceWeight;
                    faceMatch = true;
                } else {
                    score -= 60;
                    alert = alert != null ? alert + "; Unauthorized face detected" : "Unauthorized face detected";
                }
            } else {
                score += faceWeight / 2;
            }
        } else {
            score -= 40;
            alert = alert != null ? alert + "; User absence detected" : "User absence detected";
        }

        // Typing
        BehaviorBaseline baseline = session.getBehaviorBaseline();
        if (baseline != null && baseline.getSampleCount() > 0 && payload.getTypingSpeedWpm() != null) {
            double diff = Math.abs(baseline.getAvgTypingSpeedWpm() - payload.getTypingSpeedWpm());
            double allowed = Math.max(10, baseline.getAvgTypingSpeedWpm() * TYPING_TOLERANCE);
            if (diff <= allowed) {
                score += typingWeight;
            } else {
                score -= 20;
                if (alert == null) alert = "Behavior mismatch detected";
            }
        } else {
            score += typingWeight;
        }

        // Mouse
        if (baseline != null && baseline.getSampleCount() > 0 && payload.getMouseVelocity() != null && baseline.getAvgMouseVelocity() > 0) {
            double diff = Math.abs(baseline.getAvgMouseVelocity() - payload.getMouseVelocity());
            double allowed = baseline.getAvgMouseVelocity() * MOUSE_TOLERANCE;
            if (diff <= allowed) {
                score += mouseWeight;
            } else {
                score -= 20;
                if (alert == null) alert = "Behavior mismatch detected";
            }
        } else {
            score += mouseWeight;
        }

        // Presence
        if (payload.isUserPresenceDetected()) {
            score += presenceWeight;
        }

        // AI: Liveness (blink detected = real person, not photo)
        if (Boolean.TRUE.equals(payload.getLivenessDetected())) {
            score += 5;
        }

        // AI: Face quality (poor lighting/angle = small penalty)
        if (payload.getFaceQualityScore() != null) {
            if (payload.getFaceQualityScore() < 0.4) {
                score -= 10;
                if (alert == null) alert = "Face quality low. Improve lighting or look at camera.";
            } else if (payload.getFaceQualityScore() >= 0.7) {
                score += 5;
            }
        }

        // Device in frame (phone, etc.) – client may use object detection
        if (Boolean.TRUE.equals(payload.getDeviceDetected())) {
            score -= 30;
            if (alert == null) alert = "Phone or device detected in front of camera";
        }

        // AI: Behavioral anomaly – stricter penalty when deviation is large
        if (baseline != null && baseline.getSampleCount() >= 5) {
            if (payload.getTypingSpeedWpm() != null && baseline.getAvgTypingSpeedWpm() > 0) {
                double typingRatio = Math.abs(baseline.getAvgTypingSpeedWpm() - payload.getTypingSpeedWpm()) / Math.max(1, baseline.getAvgTypingSpeedWpm());
                if (typingRatio > 1.0) {
                    score -= 10;
                    if (alert == null) alert = "Typing pattern anomaly detected";
                }
            }
            if (payload.getMouseVelocity() != null && baseline.getAvgMouseVelocity() > 0) {
                double mouseRatio = Math.abs(baseline.getAvgMouseVelocity() - payload.getMouseVelocity()) / baseline.getAvgMouseVelocity();
                if (mouseRatio > 1.0) {
                    score -= 10;
                    if (alert == null) alert = "Mouse movement anomaly detected";
                }
            }
        }

        int previousScore = session.getTrustScore();
        int newScore = Math.max(0, Math.min(100, previousScore / 2 + score / 2));
        session.setTrustScore(newScore);
        session.setLastActivityAt(System.currentTimeMillis());

        if (newScore < terminateThreshold) {
            session.setState(SessionState.TERMINATED);
            sessionService.terminateSession(sessionId);
            sessionRepository.save(session);
            TrustScoreResponse r = new TrustScoreResponse();
            r.setTrustScore(0);
            r.setSessionState(SessionState.TERMINATED);
            r.setAlertMessage(alert != null ? alert : "Session terminated due to low trust score");
            r.setRequireReauth(true);
            r.setSessionTerminated(true);
            return r;
        }

        if (newScore < lockThreshold) {
            session.setState(SessionState.LOCKED);
            session.setLockReason(alert != null ? alert : "Trust score below threshold");
            sessionService.lockSession(sessionId, session.getLockReason());
        }

        sessionRepository.save(session);

        TrustScoreResponse r = new TrustScoreResponse();
        r.setTrustScore(newScore);
        r.setSessionState(session.getState());
        r.setAlertMessage(alert);
        r.setRequireReauth(session.getState() == SessionState.LOCKED);
        r.setSessionTerminated(false);
        return r;
    }
}
