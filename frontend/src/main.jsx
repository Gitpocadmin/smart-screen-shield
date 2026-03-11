import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './services/authContext';
import { ScreenSecurityProvider } from './contexts/ScreenSecurityContext';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <ScreenSecurityProvider>
          <App />
        </ScreenSecurityProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
