import { createContext, useContext, useState, useCallback } from 'react';

const ScreenSecurityContext = createContext(null);

export function ScreenSecurityProvider({ children }) {
  const [state, setState] = useState({
    isBlurred: false,
    reason: null,
  });

  const setBlurred = useCallback((reason) => {
    setState({ isBlurred: true, reason: reason || 'Suspicious activity detected' });
  }, []);

  const clearBlur = useCallback(() => {
    setState({ isBlurred: false, reason: null });
  }, []);

  const value = {
    isBlurred: state.isBlurred,
    reason: state.reason,
    setBlurred,
    clearBlur,
  };

  return (
    <ScreenSecurityContext.Provider value={value}>
      {children}
    </ScreenSecurityContext.Provider>
  );
}

export function useScreenSecurity() {
  const ctx = useContext(ScreenSecurityContext);
  if (!ctx) {
    throw new Error('useScreenSecurity must be used within ScreenSecurityProvider');
  }
  return ctx;
}
