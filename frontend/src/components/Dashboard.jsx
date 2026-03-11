import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../services/authContext';
import { api } from '../services/api';
import { useCamera } from '../services/camera/useCamera';
import { useBehaviorMonitor } from '../services/behavior-monitor/useBehaviorMonitor';
import { useScreenSecurity } from '../contexts/ScreenSecurityContext';
import {
  loadModels,
  detectAllFaces,
  euclideanDistance,
  descriptorToArray,
  getFaceQualityScore,
} from '../services/camera/faceService';
import {
  loadFaceMesh3D,
  detectFaceMesh3D,
  isFaceMesh3DReady,
  getStoredGeometry3D,
  geometryMatches,
} from '../services/camera/faceMesh3D';
import styles from './Dashboard.module.css';

/** Face match distance above this = unknown person (matches backend FACE_MATCH_THRESHOLD) */
const UNKNOWN_FACE_DISTANCE_THRESHOLD = 0.6;

const VERIFY_INTERVAL_BASE_MS = 1500;
const NO_FACE_BLUR_DELAY_MS = 1500;
const AUTO_RECOVERABLE_REASONS = [
  'Multiple faces detected',
  'Unknown person detected',
  'No face detected — operator may have left',
  'Photo or screen detected — not a real face',
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const verificationEnabled = user?.continuousVerificationEnabled !== false;
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const storedDescriptorRef = useRef(null);
  const noFaceSinceRef = useRef(null);
  const { start: startCamera, stop: stopCamera, error: cameraError, ready: cameraReady } = useCamera(videoRef);
  const { getSnapshot } = useBehaviorMonitor();
  const { isBlurred, reason: blurReason, setBlurred, clearBlur } = useScreenSecurity();

  const [trustScore, setTrustScore] = useState(100);
  const [verifyIntervalMs, setVerifyIntervalMs] = useState(VERIFY_INTERVAL_BASE_MS);
  const [sessionState, setSessionState] = useState('ACTIVE');
  const [alertMessage, setAlertMessage] = useState(null);
  const [faceStatus, setFaceStatus] = useState('—');
  const [behaviorStatus, setBehaviorStatus] = useState('Monitoring');
  const [depthStatus, setDepthStatus] = useState('—');
  const storedGeometry3DRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [locked, setLocked] = useState(false);
  const [terminated, setTerminated] = useState(false);
  const [needsFaceRegister, setNeedsFaceRegister] = useState(true);

  const isBlurredRef = useRef(isBlurred);
  const blurReasonRef = useRef(null);
  isBlurredRef.current = isBlurred;
  blurReasonRef.current = blurReason;

  const runVerification = useCallback(async () => {
    if (terminated || !videoRef.current || !modelsLoaded) return;

    try {
      const video = videoRef.current;
      if (video.readyState < 2) return;

      const faces = await detectAllFaces(video);
      const faceDetected = faces.length > 0;
      const multipleFaces = faces.length > 1;
      const currentlyBlurred = isBlurredRef.current;

      if (multipleFaces) {
        noFaceSinceRef.current = null;
        if (!currentlyBlurred) {
          setBlurred('Multiple faces detected');
        }
        setFaceStatus('Multiple faces');
        return;
      }

      if (!faceDetected) {
        const now = Date.now();
        if (!noFaceSinceRef.current) {
          noFaceSinceRef.current = now;
        } else if (!currentlyBlurred && now - noFaceSinceRef.current >= NO_FACE_BLUR_DELAY_MS) {
          setBlurred('No face detected — operator may have left');
        }
        setFaceStatus('No face');
        return;
      }

      noFaceSinceRef.current = null;

      let faceMatchDistance = null;
      let currentDescriptor = null;
      let faceQualityScore = null;
      let isRecognized = false;

      if (faces[0]) {
        const face = faces[0];
        if (face.descriptor) {
          currentDescriptor = descriptorToArray(face);
          if (storedDescriptorRef.current && storedDescriptorRef.current.length) {
            faceMatchDistance = euclideanDistance(storedDescriptorRef.current, currentDescriptor);
            if (faceMatchDistance != null && faceMatchDistance > UNKNOWN_FACE_DISTANCE_THRESHOLD) {
              if (!currentlyBlurred) {
                setBlurred('Unknown person detected');
              }
              setFaceStatus('Unknown');
              return;
            }
            isRecognized = faceMatchDistance != null && faceMatchDistance <= UNKNOWN_FACE_DISTANCE_THRESHOLD;
          }
        }
        faceQualityScore = getFaceQualityScore(face, video.videoWidth || 640, video.videoHeight || 480);
      }

      let depthLive = null;
      let depthOk = true;
      if (isFaceMesh3DReady() && faceDetected) {
        const meshResults = detectFaceMesh3D(video);
        if (meshResults.length > 0) {
          const mesh = meshResults[0];
          depthLive = mesh.depthCheck;
          if (!depthLive.isReal) {
            depthOk = false;
            if (!currentlyBlurred) {
              setBlurred('Photo or screen detected — not a real face');
            }
            setFaceStatus('Spoof detected');
            return;
          }
          if (mesh.geometry && storedGeometry3DRef.current) {
            geometryMatches(storedGeometry3DRef.current, mesh.geometry);
          }
        }
      }

      if (currentlyBlurred && isRecognized && !multipleFaces && depthOk) {
        const currentReason = blurReasonRef.current;
        if (AUTO_RECOVERABLE_REASONS.includes(currentReason)) {
          clearBlur();
        }
      }

      setFaceStatus('Detected');

      const behavior = getSnapshot();
      const payload = {
        faceDescriptor: currentDescriptor ? Array.from(currentDescriptor) : null,
        faceDetected,
        multipleFacesDetected: multipleFaces,
        faceMatchDistance: faceMatchDistance != null ? faceMatchDistance : null,
        deviceDetected: false,
        typingSpeedWpm: behavior.typingSpeedWpm,
        recentKeyIntervalsMs: behavior.recentKeyIntervalsMs,
        mouseVelocity: behavior.mouseVelocity,
        recentMouseVelocities: behavior.recentMouseVelocities,
        userPresenceDetected: faceDetected,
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
      setBehaviorStatus('Active');
      if (depthLive) {
        setDepthStatus(depthLive.isReal ? '3D verified' : 'Flat (possible spoof)');
      } else {
        setDepthStatus(isFaceMesh3DReady() ? (faceDetected ? 'Scanning…' : '—') : 'Loading…');
      }
      setVerifyIntervalMs(() => {
        if (newScore < 50) return 1000;
        if (newScore < 70) return 1500;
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
      if (err?.message?.includes('Session expired') || err?.message?.includes('401')) {
        setAlertMessage('Session expired. Please sign in again.');
      } else if (err?.message) {
        setAlertMessage(err.message);
      }
    }
  }, [modelsLoaded, terminated, getSnapshot, stopCamera, verifyIntervalMs, setBlurred, clearBlur]);

  useEffect(() => {
    if (!verificationEnabled) return;
    let mounted = true;
    loadModels()
      .then(() => mounted && setModelsLoaded(true))
      .catch(() => mounted && setModelsLoaded(false));
    loadFaceMesh3D().catch(() => {});
    storedGeometry3DRef.current = getStoredGeometry3D();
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
        <div className={styles.cyberGrid} />
        <div className={styles.glowTop} />
        <div className={styles.terminated}>
          <span className="material-symbols-outlined" style={{ fontSize: '2.5rem', color: 'var(--danger)', marginBottom: '0.5rem' }}>gpp_bad</span>
          <h1>Session Ended</h1>
          <p>This session was terminated for security reasons. Please sign in again to continue.</p>
          <button className={styles.buttonDanger} onClick={handleLogout}>Sign in again</button>
        </div>
      </div>
    );
  }

  const scoreLevel = trustScore >= 70 ? 'high' : trustScore >= 50 ? 'mid' : 'low';
  const scoreLabel = trustScore >= 70 ? 'Secure' : trustScore >= 50 ? 'Caution' : 'Critical';
  const scoreIcon = trustScore >= 70 ? 'verified_user' : trustScore >= 50 ? 'warning' : 'gpp_bad';

  const layers = [
    { icon: 'face', label: 'Face Recognition', status: faceStatus, ok: faceStatus === 'Detected' },
    { icon: 'view_in_ar', label: '3D Depth Analysis', status: depthStatus, ok: depthStatus === '3D verified' },
    { icon: 'keyboard', label: 'Behavior Biometrics', status: behaviorStatus, ok: behaviorStatus === 'Active' },
  ];

  return (
    <div className={styles.wrapper}>
      <div className={styles.cyberGrid} />
      <div className={styles.glowTop} />
      <header className={styles.header}>
        <div className={styles.headerLogo}>
          <img src="/assets/logo.svg" alt="" className={styles.headerLogoIcon} />
          <h1>SmartScreenShield</h1>
        </div>
        {verificationEnabled && <span className={styles.monitoredBadge}>Session monitored</span>}
        <span className={styles.user}>{user?.username}</span>
        <button type="button" className={styles.testBlurBtn} onClick={() => setBlurred('Test – screen protection is working')} title="Verify blur overlay">
          <span className="material-symbols-outlined" style={{ fontSize: '0.9rem' }}>blur_on</span>
          Test Protection
        </button>
        <Link to="/settings" className={styles.settingsLink}>
          <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>settings</span>
        </Link>
        <button className={styles.logout} onClick={handleLogout}>
          <span className="material-symbols-outlined" style={{ fontSize: '0.9rem' }}>logout</span>
          Logout
        </button>
      </header>

      {verificationEnabled && locked && (
        <div className={styles.lockBanner}>
          <div className={styles.lockBannerContent}>
            <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>lock</span>
            <p>Session locked — {alertMessage || 'Trust score below threshold. Re-verify to continue.'}</p>
          </div>
          <button className={styles.button} onClick={handleUnlock}>Unlock session</button>
        </div>
      )}

      <main className={styles.main}>
        {!verificationEnabled ? (
          <div className={styles.offState}>
            <div className={styles.offStateIcon}>
              <span className="material-symbols-outlined">shield</span>
            </div>
            <h2>Continuous Verification is Off</h2>
            <p>Camera and behavior monitoring are disabled. Enable them for real-time identity protection.</p>
            <Link to="/settings" className={styles.button}>Enable in Settings</Link>
          </div>
        ) : (
        <>
          {/* Security Overview Banner */}
          <section className={styles.heroBanner} data-level={scoreLevel}>
            <div className={styles.heroLeft}>
              <div className={styles.heroScoreWrap}>
                <span className={`material-symbols-outlined ${styles.heroScoreIcon}`} data-level={scoreLevel}>{scoreIcon}</span>
                <div>
                  <div className={styles.heroScore}>{trustScore}<span className={styles.heroScoreMax}>/100</span></div>
                  <div className={styles.heroScoreLabel} data-level={scoreLevel}>{scoreLabel}</div>
                </div>
              </div>
              <div className={styles.heroMeta}>
                <div className={styles.heroMetaItem}>
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>person</span>
                  <span>{user?.username}</span>
                </div>
                <div className={styles.heroMetaItem}>
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>radio_button_checked</span>
                  <span>Status: <strong>{sessionState}</strong></span>
                </div>
              </div>
            </div>
            <div className={styles.heroRight}>
              <div className={styles.videoWrap}>
                <video ref={videoRef} autoPlay playsInline muted className={styles.video} />
                <canvas ref={canvasRef} className={styles.canvas} />
                {!cameraReady && !cameraError && (
                  <div className={styles.cameraPlaceholder}>
                    <span className="material-symbols-outlined" style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>videocam</span>
                    Starting camera…
                  </div>
                )}
                <div className={styles.videoLabel}>
                  <span className={styles.videoLabelDot} />
                  LIVE
                </div>
              </div>
              {cameraError && (
                <>
                  <p className={styles.error}>{cameraError}</p>
                  <button type="button" className={styles.buttonSm} onClick={() => startCamera()}>Retry Camera</button>
                </>
              )}
              {!cameraReady && !cameraError && (
                <button type="button" className={styles.buttonSm} onClick={() => startCamera()}>Start Camera</button>
              )}
              {cameraReady && needsFaceRegister && modelsLoaded && (
                <button type="button" className={styles.buttonSm} onClick={() => navigate('/verify-face')}>Register Face</button>
              )}
            </div>
          </section>

          {/* Protection Layers */}
          <div className={styles.grid}>
            {layers.map((layer) => (
              <div key={layer.label} className={`${styles.layerCard} ${layer.ok ? styles.layerOk : styles.layerWarn}`}>
                <div className={styles.layerIconWrap} data-ok={layer.ok}>
                  <span className="material-symbols-outlined">{layer.icon}</span>
                </div>
                <div className={styles.layerInfo}>
                  <span className={styles.layerLabel}>{layer.label}</span>
                  <span className={styles.layerStatus} data-ok={layer.ok}>{layer.status}</span>
                </div>
                <div className={styles.layerIndicator} data-ok={layer.ok}>
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>
                    {layer.ok ? 'check_circle' : 'pending'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Row: How It Works + Quick Actions */}
          <div className={styles.bottomRow}>
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <span className="material-symbols-outlined" style={{ fontSize: '1.1rem', color: 'var(--primary)' }}>info</span>
                <h2>How SmartScreenShield Protects You</h2>
              </div>
              <ul className={styles.featureList}>
                <li>
                  <span className="material-symbols-outlined">face</span>
                  <div><strong>Face Match</strong><p>Continuously verifies the registered operator is present</p></div>
                </li>
                <li>
                  <span className="material-symbols-outlined">view_in_ar</span>
                  <div><strong>3D Depth Scan</strong><p>Analyzes facial depth to prevent flat-image spoofing</p></div>
                </li>
                <li>
                  <span className="material-symbols-outlined">keyboard</span>
                  <div><strong>Behavior Analysis</strong><p>Monitors typing speed & mouse patterns for anomalies</p></div>
                </li>
              </ul>
            </section>

            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <span className="material-symbols-outlined" style={{ fontSize: '1.1rem', color: 'var(--primary)' }}>bolt</span>
                <h2>Quick Actions</h2>
              </div>
              <div className={styles.quickActions}>
                <button type="button" className={styles.actionBtn} onClick={() => setBlurred('Test – screen protection is working')}>
                  <span className="material-symbols-outlined">blur_on</span>
                  Test Screen Blur
                </button>
                <button type="button" className={styles.actionBtn} onClick={() => navigate('/verify-face')}>
                  <span className="material-symbols-outlined">face_retouching_natural</span>
                  Re-register Face
                </button>
                <Link to="/settings" className={styles.actionBtn}>
                  <span className="material-symbols-outlined">tune</span>
                  Verification Settings
                </Link>
              </div>
              {alertMessage && (
                <div className={styles.alert}>
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem', flexShrink: 0 }}>error</span>
                  <div>
                    {alertMessage}
                    {(alertMessage.includes('Session expired') || alertMessage.includes('sign in again')) && (
                      <button type="button" className={styles.buttonSm} onClick={() => { stopCamera(); logout(); navigate('/login'); }} style={{ marginTop: '0.5rem' }}>
                        Sign in again
                      </button>
                    )}
                  </div>
                </div>
              )}
              <div className={styles.securityTag}>
                <span className="material-symbols-outlined" style={{ fontSize: '0.75rem' }}>verified_user</span>
                AES-256 End-to-End Encrypted Session
              </div>
            </section>
          </div>
        </>
        )}
      </main>
    </div>
  );
}
