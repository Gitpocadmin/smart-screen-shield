import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './services/authContext';
import { useScreenSecurity } from './contexts/ScreenSecurityContext';
import { usePageVisibility } from './hooks/usePageVisibility';
import Login from './components/Login';
import Register from './components/Register';
import FaceCapture from './components/FaceCapture';
import Dashboard from './components/Dashboard';
import Settings from './components/Settings';
import ScreenBlurOverlay from './components/ScreenBlurOverlay';

function PrivateRoute({ children }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function AppContent() {
  const { token, user } = useAuth();
  const verificationEnabled = !!token && user?.continuousVerificationEnabled !== false;
  const { setBlurred, clearBlur, reason } = useScreenSecurity();
  const reasonRef = React.useRef(reason);
  reasonRef.current = reason;
  usePageVisibility({
    onInactive: () => setBlurred('Tab or window inactive'),
    onActive: () => {
      if (reasonRef.current === 'Tab or window inactive') {
        clearBlur();
      }
    },
    enabled: verificationEnabled,
  });
  return (
    <>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/verify-face"
        element={
          <PrivateRoute>
            <FaceCapture />
          </PrivateRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <PrivateRoute>
            <Settings />
          </PrivateRoute>
        }
      />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <ScreenBlurOverlay />
    </>
  );
}

export default function App() {
  return <AppContent />;
}
