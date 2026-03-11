import { useState, useEffect, useRef, useCallback } from 'react';

export function useCamera(videoRef) {
  const [stream, setStream] = useState(null);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);
  const streamRef = useRef(null);

  const start = useCallback(async () => {
    if (!videoRef?.current) {
      setError('Video element not ready');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera not supported. Use HTTPS or localhost.');
      return;
    }
    setError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });
      streamRef.current = mediaStream;
      const video = videoRef.current;
      video.srcObject = mediaStream;
      setStream(mediaStream);
      await new Promise((resolve, reject) => {
        video.onloadeddata = () => resolve();
        video.onerror = () => reject(new Error('Video failed to load'));
        if (video.readyState >= 2) resolve();
      });
      await video.play().catch(() => {});
      setReady(true);
    } catch (e) {
      const msg = e.name === 'NotAllowedError' ? 'Camera permission denied. Allow camera and try again.' : (e.message || 'Camera access failed');
      setError(msg);
    }
  }, [videoRef]);

  const stop = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setStream(null);
    setReady(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  return { start, stop, error, ready };
}
