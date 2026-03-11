import { useState, useEffect, useRef, useCallback } from 'react';
import { useCamera } from '../services/camera/useCamera';
import { api } from '../services/api';
import {
  loadModels,
  detectAllFaces,
  euclideanDistance,
} from '../services/camera/faceService';
import {
  loadFaceMesh3D,
  detectFaceMesh3D,
  isFaceMesh3DReady,
  getStoredGeometry3D,
  geometryMatches,
} from '../services/camera/faceMesh3D';
import styles from './FaceVerifyUnlock.module.css';

const FACE_MATCH_THRESHOLD = 0.6;
const CHECK_INTERVAL_MS = 300;
const VERIFY_TIMEOUT_MS = 60000;

export default function FaceVerifyUnlock({ onVerified, onCancel, reason }) {
  const videoRef = useRef(null);
  const [status, setStatus] = useState('initializing');
  const [message, setMessage] = useState('Starting verification…');
  const [progress, setProgress] = useState({ models: false, camera: false, session: false });
  const storedDescriptorRef = useRef(null);
  const storedGeometry3DRef = useRef(null);
  const checkIntervalRef = useRef(null);
  const timeoutRef = useRef(null);
  const mountedRef = useRef(true);
  const verificationRunningRef = useRef(false);

  const { start: startCamera, stop: stopCamera, error: cameraError, ready: cameraReady } = useCamera(videoRef);

  const stopVerification = useCallback(() => {
    if (checkIntervalRef.current) {
      clearInterval(checkIntervalRef.current);
      checkIntervalRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    verificationRunningRef.current = false;
    stopCamera();
  }, [stopCamera]);

  useEffect(() => {
    mountedRef.current = true;

    let sessionResult = null;
    let modelsReady = false;

    const initSession = async () => {
      try {
        const session = await api.getSession();
        const stored = session?.faceDescriptor;
        if (!stored || !Array.isArray(stored) || stored.length === 0) {
          throw new Error('No face registered for this session. Please sign in again.');
        }
        storedDescriptorRef.current = stored;
        sessionResult = stored;
        if (mountedRef.current) setProgress(p => ({ ...p, session: true }));
      } catch (e) {
        if (mountedRef.current) {
          setStatus('error');
          setMessage(e?.message || 'Could not load session.');
        }
      }
    };

    const initModels = async () => {
      try {
        await loadModels();
        loadFaceMesh3D().catch(() => {});
        storedGeometry3DRef.current = getStoredGeometry3D();
        modelsReady = true;
        if (mountedRef.current) setProgress(p => ({ ...p, models: true }));
      } catch {
        if (mountedRef.current) {
          setStatus('error');
          setMessage('Face models failed to load.');
        }
      }
    };

    Promise.all([initSession(), initModels()]).then(() => {
      if (mountedRef.current && sessionResult && modelsReady) {
        startCamera();
      }
    });

    return () => {
      mountedRef.current = false;
    };
  }, [startCamera]);

  useEffect(() => {
    if (cameraError && mountedRef.current) {
      setStatus('error');
      setMessage(cameraError);
    }
  }, [cameraError]);

  useEffect(() => {
    if (cameraReady && mountedRef.current) {
      setProgress(p => ({ ...p, camera: true }));
    }
  }, [cameraReady]);

  useEffect(() => {
    if (
      progress.models &&
      progress.camera &&
      progress.session &&
      !verificationRunningRef.current &&
      status !== 'error' &&
      status !== 'success'
    ) {
      verificationRunningRef.current = true;
      setStatus('verifying');
      setMessage('Look at the camera…');

      const check = async () => {
        if (!videoRef.current || !storedDescriptorRef.current) return;
        try {
          if (isFaceMesh3DReady()) {
            const meshResults = detectFaceMesh3D(videoRef.current);
            if (meshResults.length > 0 && !meshResults[0].depthCheck.isReal) {
              if (mountedRef.current) {
                setMessage('Photo or flat screen detected — show your real face.');
              }
              return;
            }
          }

          const allFaces = await detectAllFaces(videoRef.current);
          if (!allFaces || allFaces.length === 0) return;

          if (allFaces.length > 1) {
            if (mountedRef.current) {
              setMessage('Multiple faces detected — please ensure only you are in front of the camera.');
            }
            return;
          }

          const face = allFaces[0];
          if (!face?.descriptor) return;
          const current = Array.from(face.descriptor);
          const distance = euclideanDistance(storedDescriptorRef.current, current);
          if (distance != null && distance <= FACE_MATCH_THRESHOLD) {
            let geo3DOk = true;
            if (isFaceMesh3DReady() && storedGeometry3DRef.current) {
              const meshResults = detectFaceMesh3D(videoRef.current);
              if (meshResults.length > 0 && meshResults[0].geometry) {
                geo3DOk = geometryMatches(storedGeometry3DRef.current, meshResults[0].geometry);
              }
            }
            if (geo3DOk) {
              stopVerification();
              if (mountedRef.current) {
                setStatus('success');
                setMessage('Verified!');
                onVerified();
              }
            } else if (mountedRef.current) {
              setMessage('3D face structure mismatch — keep looking at the camera…');
            }
          } else if (mountedRef.current) {
            setMessage('Face not recognized — keep looking at the camera…');
          }
        } catch {
          // ignore single-frame errors
        }
      };

      check();
      checkIntervalRef.current = setInterval(check, CHECK_INTERVAL_MS);
      timeoutRef.current = setTimeout(() => {
        if (checkIntervalRef.current) {
          clearInterval(checkIntervalRef.current);
          checkIntervalRef.current = null;
        }
        if (mountedRef.current) {
          setStatus('error');
          setMessage('Verification timed out. Please try again.');
        }
      }, VERIFY_TIMEOUT_MS);
    }
  }, [progress, status, onVerified, stopVerification]);

  useEffect(() => {
    return () => {
      stopVerification();
    };
  }, [stopVerification]);

  const handleRetry = () => {
    verificationRunningRef.current = false;
    setStatus('initializing');
    setMessage('Restarting…');
    setProgress({ models: false, camera: false, session: false });

    Promise.all([
      loadModels().then(() => mountedRef.current && setProgress(p => ({ ...p, models: true }))),
      api.getSession().then(session => {
        const stored = session?.faceDescriptor;
        if (!stored || !Array.isArray(stored) || stored.length === 0) {
          throw new Error('No face registered.');
        }
        storedDescriptorRef.current = stored;
        if (mountedRef.current) setProgress(p => ({ ...p, session: true }));
      }),
    ])
      .then(() => mountedRef.current && startCamera())
      .catch(e => {
        if (mountedRef.current) {
          setStatus('error');
          setMessage(e?.message || 'Retry failed.');
        }
      });
  };

  const handleCancel = () => {
    stopVerification();
    onCancel?.();
  };

  const showVideo = status === 'initializing' || status === 'verifying';

  return (
    <div className={styles.wrapper}>
      <div className={styles.statusRow}>
        {status === 'verifying' && <span className={styles.spinner} />}
        <p className={styles.message}>{message}</p>
      </div>

      {showVideo && (
        <div className={styles.videoWrap}>
          <video ref={videoRef} autoPlay playsInline muted className={styles.video} />
          {status === 'initializing' && (
            <div className={styles.videoLoading}>
              <span className={styles.spinnerLarge} />
              <span className={styles.loadingLabel}>
                {!progress.models ? 'Loading models…' : !progress.camera ? 'Starting camera…' : 'Fetching session…'}
              </span>
            </div>
          )}
        </div>
      )}

      {status === 'verifying' && (
        <p className={styles.verifyingHint}>Keep your face centered in frame</p>
      )}

      {status === 'error' && (
        <div className={styles.actions}>
          <button type="button" className={styles.verifyBtn} onClick={handleRetry}>
            Try again
          </button>
          {onCancel && (
            <button type="button" className={styles.cancelBtn} onClick={handleCancel}>
              Cancel
            </button>
          )}
        </div>
      )}

      {showVideo && onCancel && (
        <button type="button" className={styles.cancelBtn} onClick={handleCancel}>
          Cancel
        </button>
      )}
    </div>
  );
}
