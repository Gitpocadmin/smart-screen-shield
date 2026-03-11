import { createContext, useContext, useState, useCallback } from 'react';
import { api } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('smartscreenshield_token'));
  const [user, setUser] = useState(() => {
    try {
      const u = localStorage.getItem('smartscreenshield_user');
      if (!u) return null;
      const parsed = JSON.parse(u);
      if (parsed && parsed.continuousVerificationEnabled === undefined) parsed.continuousVerificationEnabled = true;
      return parsed;
    } catch {
      return null;
    }
  });

  const login = useCallback(async (username, password) => {
    const data = await api.login(username, password);
    const userData = {
      username: data.username,
      sessionId: data.sessionId,
      continuousVerificationEnabled: data.continuousVerificationEnabled !== false,
    };
    localStorage.setItem('smartscreenshield_token', data.token);
    localStorage.setItem('smartscreenshield_user', JSON.stringify(userData));
    setToken(data.token);
    setUser(userData);
    return data;
  }, []);

  const updateUserSetting = useCallback((key, value) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [key]: value };
      localStorage.setItem('smartscreenshield_user', JSON.stringify(next));
      return next;
    });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('smartscreenshield_token');
    localStorage.removeItem('smartscreenshield_user');
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, login, logout, updateUserSetting }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
