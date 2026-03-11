const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('smartscreenshield_token');
}

function getAuthHeaders() {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const api = {
  async login(username, password) {
    let res;
    try {
      res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
    } catch (e) {
      throw new Error('Cannot reach server. Is the backend running on port 8080?');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Login failed');
    return data;
  },

  async register(username, password, continuousVerificationEnabled = true) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, continuousVerificationEnabled }),
    });
    if (!res.ok) throw new Error('Registration failed');
    return res.json();
  },

  async getSettings() {
    let res;
    try {
      res = await fetch(`${API_BASE}/settings`, { headers: getAuthHeaders() });
    } catch (e) {
      throw new Error('Cannot reach server. Is the backend running on port 8080?');
    }
    if (res.status === 401) throw new Error('Session expired. Please sign in again.');
    if (!res.ok) throw new Error('Failed to load settings');
    return res.json();
  },

  async updateSettings(settings) {
    let res;
    try {
      res = await fetch(`${API_BASE}/settings`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(settings || {}),
      });
    } catch (e) {
      throw new Error('Cannot reach server. Is the backend running on port 8080?');
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error(data.message || 'Session expired. Please sign in again.');
    if (!res.ok) throw new Error(data.message || 'Failed to update settings');
    return data;
  },

  async getSession() {
    const res = await fetch(`${API_BASE}/session/me`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Session invalid');
    return res.json();
  },

  async registerFace(descriptor) {
    const res = await fetch(`${API_BASE}/session/face/register`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ descriptor }),
    });
    if (!res.ok) throw new Error('Face registration failed');
    return res.json();
  },

  async updateBehavior(data) {
    const res = await fetch(`${API_BASE}/session/behavior`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Behavior update failed');
    return res.json();
  },

  async verify(payload) {
    let res;
    try {
      res = await fetch(`${API_BASE}/verify`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
    } catch (e) {
      throw new Error('Cannot reach server.');
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error('Session expired. Please sign in again.');
    if (!res.ok) throw new Error(data.message || 'Verification failed');
    return data;
  },

  async unlock() {
    const res = await fetch(`${API_BASE}/session/unlock`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Unlock failed');
    return res.json();
  },
};
