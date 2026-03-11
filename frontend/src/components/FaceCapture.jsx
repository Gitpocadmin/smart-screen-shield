import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../services/authContext';
import { useCamera } from '../services/camera/useCamera';
import { loadModels, detectAllFaces, descriptorToArray } from '../services/camera/faceService';
import { loadFaceMesh3D, detectFaceMesh3D, storeGeometry3D, isFaceMesh3DReady } from '../services/camera/faceMesh3D';
import { api } from '../services/api';
import styles from './FaceCapture.module.css';

/**
 * Shown immediately after login. User must capture their face once;
 * it is saved for the session. Then continuous verification runs on the dashboard.
 */
export default function FaceCapture() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const videoRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  useEffect(() => {
    if (user?.continuousVerificationEnabled === false) {
      navigate('/', { replace: true });
    }
  }, [user?.continuousVerificationEnabled, navigate]);
  const [status, setStatus] = useState('loading'); // loading | ready | capturing | done | error
  const [message, setMessage] = useState('Loading…');
  const { start: startCamera, stop: stopCamera, error: cameraError, ready: cameraReady } = useCamera(videoRef);

  function loadModelsWithRetry() {
    setMessage('Loading face recognition models…');
    setStatus('loading');
    Promise.all([
      loadModels(),
      loadFaceMesh3D().catch(() => {}),
    ])
      .then(() => {
        setModelsLoaded(true);
      })
      .catch(() => {
        setStatus('error');
        setMessage('Failed to load face models. Check internet or try again.');
      });
  }

  useEffect(() => {
    loadModelsWithRetry();
  }, []);

  useEffect(() => {
    if (!modelsLoaded) return;
    const t = setTimeout(() => {
      if (videoRef.current && !cameraReady && !cameraError) startCamera();
    }, 500);
    return () => clearTimeout(t);
  }, [modelsLoaded, cameraReady, cameraError, startCamera]);

  useEffect(() => {
    if (cameraReady && modelsLoaded && status !== 'done') {
      setStatus('ready');
      setMessage('Look at the camera, then click "Save my face" below.');
    }
  }, [cameraReady, modelsLoaded]);

  useEffect(() => {
    if (cameraError) {
      setStatus('error');
      setMessage(cameraError);
    }
  }, [cameraError]);

  async function handleCapture() {
    if (!videoRef.current || !modelsLoaded) {
      setMessage('Please wait for camera and face detection to load.');
      return;
    }
    setStatus('capturing');
    setMessage('Detecting face…');
    try {
      // Give video a moment to have a valid frame
      await new Promise((r) => setTimeout(r, 200));
      const video = videoRef.current;
      if (!video || video.readyState < 2) {
        setStatus('ready');
        setMessage('Camera not ready. Wait a second and try again.');
        return;
      }
      const faces = await detectAllFaces(video);
      if (!faces || faces.length === 0) {
        setStatus('ready');
        setMessage('No face detected. Look straight at the camera in good light and click "Save my face" again.');
        return;
      }
      if (faces.length > 1) {
        setStatus('ready');
        setMessage('Only one person in frame, please. Try again.');
        return;
      }
      const arr = descriptorToArray(faces[0]);
      if (!arr || arr.length === 0) {
        setStatus('ready');
        setMessage('Could not read face data. Try again.');
        return;
      }
      if (isFaceMesh3DReady()) {
        const meshResults = detectFaceMesh3D(video);
        if (meshResults.length === 1 && meshResults[0].geometry) {
          storeGeometry3D(meshResults[0].geometry);
        }
      }
      setMessage('Saving…');
      await api.registerFace(arr);
      setStatus('done');
      setMessage('Face saved. Taking you to dashboard…');
      stopCamera();
      setTimeout(() => navigate('/', { replace: true }), 800);
    } catch (e) {
      setStatus('ready');
      setMessage(e?.message || 'Failed to save. Check connection and try again.');
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.cyberGrid} />
      <div className={styles.glowEffect} />
      <div className={styles.card}>
        <div className={styles.badge}>Identity verification</div>
        <h1 className={styles.title}>Verify your identity</h1>
        <p className={styles.subtitle}>
          For your security, we need to capture your face once. It will be used to continuously verify it’s you during this session.
        </p>
        <div className={styles.videoWrap}>
          <video ref={videoRef} autoPlay playsInline muted className={styles.video} />
          {!cameraReady && !cameraError && (
            <div className={styles.placeholder}>
              {status === 'loading' ? 'Loading…' : 'Click "Start camera" below to allow access.'}
            </div>
          )}
        </div>
        {cameraError && <p className={styles.error}>{cameraError}</p>}
        <p className={styles.message}>{message}</p>
        {!cameraReady && !cameraError && (
          <button type="button" className={styles.button} onClick={() => startCamera()}>
            Start camera
          </button>
        )}
        {cameraReady && status !== 'done' && (
          <button type="button" className={styles.button} onClick={handleCapture} disabled={status === 'capturing'}>
            {status === 'capturing' ? 'Saving…' : 'Save my face'}
          </button>
        )}
        {cameraError && (
          <button type="button" className={styles.buttonSecondary} onClick={() => startCamera()}>
            Retry camera
          </button>
        )}
        {status === 'error' && message.includes('face models') && (
          <button type="button" className={styles.button} onClick={() => loadModelsWithRetry()}>
            Retry loading models
          </button>
        )}
      </div>
    </div>
  );
}
