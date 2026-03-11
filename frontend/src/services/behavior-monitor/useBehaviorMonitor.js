import { useRef, useCallback, useEffect } from 'react';

const KEY_INTERVAL_HISTORY = 30;
const MOUSE_VELOCITY_HISTORY = 50;
const MOUSE_DECAY = 0.92;

export function useBehaviorMonitor() {
  const lastKeyTime = useRef(0);
  const keyIntervals = useRef([]);
  const mouseVelocities = useRef([]);
  const lastMouse = useRef({ x: 0, y: 0, t: 0 });
  const velocity = useRef(0);

  const recordKey = useCallback(() => {
    const now = Date.now();
    if (lastKeyTime.current > 0) {
      const interval = now - lastKeyTime.current;
      keyIntervals.current.push(interval);
      if (keyIntervals.current.length > KEY_INTERVAL_HISTORY) {
        keyIntervals.current.shift();
      }
    }
    lastKeyTime.current = now;
  }, []);

  const recordMouse = useCallback((e) => {
    const now = Date.now();
    const dt = (now - lastMouse.current.t) / 1000;
    if (dt > 0 && dt < 1) {
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      const v = Math.sqrt(dx * dx + dy * dy) / dt;
      velocity.current = velocity.current * MOUSE_DECAY + v * (1 - MOUSE_DECAY);
      mouseVelocities.current.push(velocity.current);
      if (mouseVelocities.current.length > MOUSE_VELOCITY_HISTORY) {
        mouseVelocities.current.shift();
      }
    }
    lastMouse.current = { x: e.clientX, y: e.clientY, t: now };
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', recordKey);
    window.addEventListener('mousemove', recordMouse);
    return () => {
      window.removeEventListener('keydown', recordKey);
      window.removeEventListener('mousemove', recordMouse);
    };
  }, [recordKey, recordMouse]);

  const getTypingSpeedWpm = useCallback(() => {
    const intervals = keyIntervals.current;
    if (intervals.length < 2) return null;
    const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    if (avgMs <= 0) return null;
    const charsPerMin = (60000 / avgMs) * 5;
    return Math.min(200, charsPerMin);
  }, []);

  const getSnapshot = useCallback(() => {
    const intervals = [...keyIntervals.current];
    const velocities = [...mouseVelocities.current];
    const avgVelocity =
      velocities.length > 0 ? velocities.reduce((a, b) => a + b, 0) / velocities.length : null;
    return {
      typingSpeedWpm: getTypingSpeedWpm(),
      recentKeyIntervalsMs: intervals,
      mouseVelocity: avgVelocity,
      recentMouseVelocities: velocities,
    };
  }, [getTypingSpeedWpm]);

  return { getSnapshot, getTypingSpeedWpm };
}
