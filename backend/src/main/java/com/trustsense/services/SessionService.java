package com.trustsense.services;

import com.trustsense.models.BehaviorBaseline;
import com.trustsense.models.Session;
import com.trustsense.models.SessionState;
import com.trustsense.models.dto.FaceRegistrationRequest;
import com.trustsense.repositories.SessionRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SessionService {

    private final SessionRepository sessionRepository;

    public SessionService(SessionRepository sessionRepository) {
        this.sessionRepository = sessionRepository;
    }

    public Session getSession(String sessionId) {
        return sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));
    }

    public Session getActiveSession(String sessionId) {
        return sessionRepository.findById(sessionId)
                .filter(s -> s.getState() == SessionState.ACTIVE || s.getState() == SessionState.LOCKED)
                .orElseThrow(() -> new RuntimeException("Session not found or terminated"));
    }

    public void registerFace(String sessionId, FaceRegistrationRequest request) {
        Session session = getActiveSession(sessionId);
        if (session.getState() == SessionState.LOCKED) {
            throw new RuntimeException("Session is locked. Re-authenticate first.");
        }
        session.setFaceDescriptor(request.getDescriptor());
        session.setLastActivityAt(System.currentTimeMillis());
        sessionRepository.save(session);
    }

    public void updateBehaviorBaseline(String sessionId, Double typingWpm, List<Double> keyIntervals,
                                        Double mouseVelocity, List<Double> mouseVelocities) {
        Session session = getActiveSession(sessionId);
        BehaviorBaseline baseline = session.getBehaviorBaseline();
        if (baseline == null) {
            baseline = new BehaviorBaseline();
            session.setBehaviorBaseline(baseline);
        }
        if (typingWpm != null) {
            int n = baseline.getSampleCount();
            double avg = baseline.getAvgTypingSpeedWpm();
            baseline.setAvgTypingSpeedWpm((avg * n + typingWpm) / (n + 1));
            if (keyIntervals != null && !keyIntervals.isEmpty()) {
                double sum = keyIntervals.stream().mapToDouble(Double::doubleValue).sum();
                double newAvg = baseline.getAvgKeyIntervalMs();
                baseline.setAvgKeyIntervalMs((newAvg * n + sum / keyIntervals.size()) / (n + 1));
                List<Double> recent = baseline.getRecentKeyIntervals();
                recent.addAll(keyIntervals);
                if (recent.size() > 50) recent.subList(0, recent.size() - 50).clear();
                baseline.setRecentKeyIntervals(recent);
            }
            baseline.setSampleCount(n + 1);
        }
        if (mouseVelocity != null) {
            int n = baseline.getSampleCount();
            double avg = baseline.getAvgMouseVelocity();
            baseline.setAvgMouseVelocity((avg * n + mouseVelocity) / (n + 1));
            if (mouseVelocities != null && !mouseVelocities.isEmpty()) {
                List<Double> recent = baseline.getRecentMouseVelocities();
                recent.addAll(mouseVelocities);
                if (recent.size() > 50) recent.subList(0, recent.size() - 50).clear();
                baseline.setRecentMouseVelocities(recent);
            }
        }
        session.setLastActivityAt(System.currentTimeMillis());
        sessionRepository.save(session);
    }

    public void lockSession(String sessionId, String reason) {
        Session session = getSession(sessionId);
        session.setState(SessionState.LOCKED);
        session.setLockReason(reason);
        sessionRepository.save(session);
    }

    public void terminateSession(String sessionId) {
        Session session = getSession(sessionId);
        session.setState(SessionState.TERMINATED);
        session.setTrustScore(0);
        sessionRepository.save(session);
    }

    public void unlockSession(String sessionId, String token) {
        Session session = getSession(sessionId);
        if (session.getState() != SessionState.LOCKED) return;
        session.setState(SessionState.ACTIVE);
        session.setTrustScore(80);
        session.setLockReason(null);
        sessionRepository.save(session);
    }
}
