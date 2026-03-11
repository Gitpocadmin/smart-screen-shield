import { useEffect, useRef } from 'react';

/**
 * Listens for page visibility (tab switch, minimize) and window blur/focus.
 * When the page becomes hidden or the window loses focus, onInactive is called.
 * When the page becomes visible again, onActive is called.
 * @param {Object} options
 * @param {() => void} options.onInactive - Called when tab is switched, window minimized, or window loses focus
 * @param {() => void} [options.onActive] - Called when tab is visible again / window gains focus
 * @param {boolean} [options.enabled=true] - Whether to listen (e.g. only when verification is on)
 */
export function usePageVisibility({ onInactive, onActive, enabled = true }) {
  const onInactiveRef = useRef(onInactive);
  const onActiveRef = useRef(onActive);
  onInactiveRef.current = onInactive;
  onActiveRef.current = onActive;

  useEffect(() => {
    if (!enabled) return;

    const handleHidden = () => {
      onInactiveRef.current?.();
    };

    const handleVisible = () => {
      onActiveRef.current?.();
    };

    const handleBlur = () => {
      onInactiveRef.current?.();
    };

    const handleFocus = () => {
      onActiveRef.current?.();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) handleHidden();
      else handleVisible();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [enabled]);
}
