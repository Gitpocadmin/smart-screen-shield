import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../services/authContext';
import { api } from '../services/api';
import { useCamera } from '../services/camera/useCamera';
import { useBehaviorMonitor } from '../services/behavior-monitor/useBehaviorMonitor';
import {
  loadModels,
  detectAllFaces,
  euclideanDistance,
  descriptorToArray,
  getEyeAspectRatio,
  getFaceQualityScore,
} from '../services/camera/faceService';
import styles from './Dashboard.module.css';

const VERIFY_INTERVAL_BASE_MS = 3000;
const EAR_BLINK_THRESHOLD = 0.2;
const LIVENESS_BLINK_WINDOW_MS = 20000;

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const verificationEnabled = user?.continuousVerificationEnabled !== false;
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const storedDescriptorRef = useRef(null);
  const lastBlinkTimeRef = useRef(0);
  const prevEarRef = useRef(null);
  const { start: startCamera, stop: stopCamera, error: cameraError, ready: cameraReady } = useCamera(videoRef);
  const { getSnapshot } = useBehaviorMonitor();

  const [trustScore, setTrustScore] = useState(100);
  const [verifyIntervalMs, setVerifyIntervalMs] = useState(VERIFY_INTERVAL_BASE_MS);
  const [sessionState, setSessionState] = useState('ACTIVE');
  const [alertMessage, setAlertMessage] = useState(null);
  const [faceStatus, setFaceStatus] = useState('—');
  const [behaviorStatus, setBehaviorStatus] = useState('Monitoring');
  const [livenessStatus, setLivenessStatus] = useState('—');
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [locked, setLocked] = useState(false);
  const [terminated, setTerminated] = useState(false);
  const [needsFaceRegister, setNeedsFaceRegister] = useState(true);

  const runVerification = useCallback(async () => {
    if (terminated || !videoRef.current || !modelsLoaded) return;
    try {
      const video = videoRef.current;
      const faces = await detectAllFaces(video);
      const faceDetected = faces.length > 0;
      const multipleFaces = faces.length > 1;
      let faceMatchDistance = null;
      let currentDescriptor = null;
      let faceQualityScore = null;
      let livenessDetected = false;

      if (faceDetected && faces[0]) {
        const face = faces[0];
        if (face.descriptor) {
          currentDescriptor = descriptorToArray(face);
          if (storedDescriptorRef.current && storedDescriptorRef.current.length) {
            faceMatchDistance = euclideanDistance(storedDescriptorRef.current, currentDescriptor);
          }
        }
        const ear = getEyeAspectRatio(face);
        if (ear != null) {
          const prevEar = prevEarRef.current;
          if (prevEar != null && prevEar >= EAR_BLINK_THRESHOLD && ear < EAR_BLINK_THRESHOLD) {
            lastBlinkTimeRef.current = Date.now();
          }
          prevEarRef.current = ear;
        }
        if (Date.now() - lastBlinkTimeRef.current < LIVENESS_BLINK_WINDOW_MS) {
          livenessDetected = true;
        }
        faceQualityScore = getFaceQualityScore(face, video.videoWidth || 640, video.videoHeight || 480);
      } else {
        prevEarRef.current = null;
      }

      const behavior = getSnapshot();
      const payload = {
        faceDescriptor: currentDescriptor ? Array.from(currentDescriptor) : null,
        faceDetected,
        multipleFacesDetected: multipleFaces,
        faceMatchDistance: faceMatchDistance != null ? faceMatchDistance : null,
        typingSpeedWpm: behavior.typingSpeedWpm,
        recentKeyIntervalsMs: behavior.recentKeyIntervalsMs,
        mouseVelocity: behavior.mouseVelocity,
        recentMouseVelocities: behavior.recentMouseVelocities,
        userPresenceDetected: faceDetected,
        livenessDetected: faceDetected ? livenessDetected : null,
        faceQualityScore,
        verificationIntervalMs: verifyIntervalMs,
      };

      const res = await api.verify(payload);
      if (behavior.typingSpeedWpm != null || behavior.mouseVelocity != null) {
        api.updateBehavior(behavior).catch(() => {});
      }
      const newScore = res.trustScore;
      setTrustScore(newScore);
      setSessionState(res.sessionState || 'ACTIVE');
      setAlertMessage(res.alertMessage || null);
      setFaceStatus(faceDetected ? (multipleFaces ? 'Multiple faces' : 'Detected') : 'No face');
      setBehaviorStatus('Active');
      setLivenessStatus(faceDetected ? (livenessDetected ? 'Live (blink)' : 'No blink yet') : '—');
      setVerifyIntervalMs((prev) => {
        if (newScore < 50) return 2000;
        if (newScore < 70) return 2500;
        if (newScore >= 90) return 5000;
        return VERIFY_INTERVAL_BASE_MS;
      });

      if (res.sessionTerminated) {
        setTerminated(true);
        setLocked(false);
        stopCamera();
        return;
      }
      if (res.requireReauth) {
        setLocked(true);
      }
    } catch (err) {
      setFaceStatus('Error');
      setBehaviorStatus('Error');
      setLivenessStatus('—');
      if (err?.message?.includes('Session expired') || err?.message?.includes('401')) {
        setAlertMessage('Session expired. Please sign in again.');
      } else if (err?.message) {
        setAlertMessage(err.message);
      }
    }
  }, [modelsLoaded, terminated, getSnapshot, stopCamera, verifyIntervalMs]);

  useEffect(() => {
    if (!verificationEnabled) return;
    let mounted = true;
    loadModels()
      .then(() => mounted && setModelsLoaded(true))
      .catch(() => mounted && setModelsLoaded(false));
    return () => { mounted = false; };
  }, [verificationEnabled]);

  useEffect(() => {
    if (!verificationEnabled) return;
    const t = setTimeout(() => {
      if (videoRef.current && !cameraReady && !cameraError) {
        startCamera();
      }
    }, 300);
    return () => clearTimeout(t);
  }, [verificationEnabled, cameraReady, cameraError, startCamera]);

  useEffect(() => {
    if (!verificationEnabled || terminated || !modelsLoaded) return;
    const id = setInterval(runVerification, verifyIntervalMs);
    return () => clearInterval(id);
  }, [verificationEnabled, runVerification, terminated, modelsLoaded, verifyIntervalMs]);

  const handleUnlock = useCallback(async () => {
    try {
      await api.unlock();
      setLocked(false);
      setAlertMessage(null);
    } catch {
      setAlertMessage('Unlock failed');
    }
  }, []);

  const handleLogout = useCallback(() => {
    stopCamera();
    logout();
  }, [logout, stopCamera]);

  useEffect(() => {
    if (!verificationEnabled) return;
    if (!cameraReady) return;
    const t = setTimeout(() => {
      api.getSession().then((s) => {
        setTrustScore(s.trustScore ?? 100);
        setSessionState(s.state ?? 'ACTIVE');
        const noFace = !s.faceDescriptor || s.faceDescriptor.length === 0;
        setNeedsFaceRegister(noFace);
        if (noFace) {
          navigate('/verify-face', { replace: true });
          return;
        }
        if (s.faceDescriptor && s.faceDescriptor.length) {
          storedDescriptorRef.current = s.faceDescriptor;
        }
      }).catch(() => {});
    }, 500);
    return () => clearTimeout(t);
  }, [verificationEnabled, cameraReady, navigate]);

  if (terminated) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.terminated}>
          <h1>Session ended</h1>
          <p>This session was terminated for security reasons. Please sign in again to continue.</p>
          <button className={styles.buttonDanger} onClick={handleLogout}>Sign in again</button>
        </div>
      </div>
    );
  }

  const scoreLevel = trustScore >= 70 ? 'high' : trustScore >= 50 ? 'mid' : 'low';
  const facePillClass = faceStatus === 'Detected' ? styles.pillOk : faceStatus === 'No face' || faceStatus === 'Error' ? styles.pillErr : styles.pillWarn;
  const livenessPillClass = livenessStatus === 'Live (blink)' ? styles.pillOk : livenessStatus === 'No blink yet' ? styles.pillWarn : styles.pillErr;
  const behaviorPillClass = behaviorStatus === 'Active' ? styles.pillOk : behaviorStatus === 'Error' ? styles.pillErr : styles.pillWarn;

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1>TrustSense</h1>
        {verificationEnabled && <span className={styles.monitoredBadge}>Session monitored</span>}
        <span className={styles.user}>{user?.username}</span>
        <Link to="/settings" className={styles.settingsLink}>Settings</Link>
        <button className={styles.logout} onClick={handleLogout}>Logout</button>
      </header>

      {verificationEnabled && locked && (
        <div className={styles.lockBanner}>
          <p>Session locked — {alertMessage || 'Trust score below threshold. Re-verify to continue.'}</p>
          <button className={styles.button} onClick={handleUnlock}>Unlock session</button>
        </div>
      )}

      <main className={styles.main}>
        {!verificationEnabled ? (
          <section className={styles.card}>
            <h2>Continuous verification is off</h2>
            <p className={styles.cardHint}>Camera and behavior monitoring are disabled. You can turn them on anytime in Settings.</p>
            <Link to="/settings" className={styles.button}>Enable in Settings</Link>
          </section>
        ) : (
        <div className={styles.grid}>
          <section className={styles.card}>
            <h2>Live verification</h2>
            <p className={styles.cardHint}>Face, typing and mouse activity are verified every few seconds.</p>
            <div className={styles.videoWrap}>
              <video ref={videoRef} autoPlay playsInline muted className={styles.video} />
              <canvas ref={canvasRef} className={styles.canvas} />
              {!cameraReady && !cameraError && (
                <div className={styles.cameraPlaceholder}>Starting camera…</div>
              )}
            </div>
            {cameraError && (
              <>
                <p className={styles.error}>{cameraError}</p>
                <button type="button" className={styles.button} onClick={() => startCamera()}>
                  Start camera / Retry
                </button>
              </>
            )}
            {!cameraReady && !cameraError && (
              <button type="button" className={styles.button} onClick={() => startCamera()}>
                Start camera
              </button>
            )}
            {cameraReady && needsFaceRegister && modelsLoaded && (
              <button type="button" className={styles.button} onClick={() => navigate('/verify-face')}>Save my face</button>
            )}
          </section>

          <section className={styles.card}>
            <h2>Session trust score</h2>
            <div className={styles.trustCard}>
              <div className={styles.scoreCircle} data-level={scoreLevel}>
                {trustScore}
              </div>
              <span className={styles.scoreLabel}>out of 100</span>
              <p className={styles.state}>Status: <strong>{sessionState}</strong></p>
              <p className={styles.thresholdHint}>Below 50: session locked. Below 30: session ended.</p>
            </div>
          </section>

          <section className={styles.card}>
            <h2>Verification signals</h2>
            <ul className={styles.statusList}>
              <li>
                <span>Face</span>
                <span className={`${styles.statusPill} ${facePillClass}`}>{faceStatus}</span>
              </li>
              <li>
                <span>Liveness</span>
                <span className={`${styles.statusPill} ${livenessPillClass}`}>{livenessStatus}</span>
              </li>
              <li>
                <span>Behavior</span>
                <span className={`${styles.statusPill} ${behaviorPillClass}`}>{behaviorStatus}</span>
              </li>
            </ul>
            {alertMessage && (
              <div className={styles.alert}>
                {alertMessage}
                {(alertMessage.includes('Session expired') || alertMessage.includes('sign in again')) && (
                  <button type="button" className={styles.button} onClick={() => { stopCamera(); logout(); navigate('/login'); }} style={{ marginTop: '0.5rem' }}>
                    Sign in again
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
        )}
      </main>
    </div>
  );
}
