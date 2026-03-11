import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './services/authContext';
import Login from './components/Login';
import Register from './components/Register';
import FaceCapture from './components/FaceCapture';
import Dashboard from './components/Dashboard';
import Settings from './components/Settings';

function PrivateRoute({ children }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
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
  );
}
