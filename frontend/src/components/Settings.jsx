import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../services/authContext';
import { api } from '../services/api';
import styles from './Settings.module.css';

export default function Settings() {
  const navigate = useNavigate();
  const { user, updateUserSetting } = useAuth();
  const [continuousVerificationEnabled, setContinuousVerificationEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    api.getSettings()
      .then((data) => {
        setContinuousVerificationEnabled(data.continuousVerificationEnabled !== false);
      })
      .catch((err) => {
        setContinuousVerificationEnabled(user?.continuousVerificationEnabled !== false);
        if (err?.message?.includes('Session expired') || err?.message?.includes('401')) {
          navigate('/login', { replace: true });
          return;
        }
        setMessage(err?.message || 'Failed to load settings.');
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleToggle(e) {
    const value = e.target.checked;
    setSaving(true);
    setMessage(null);
    try {
      await api.updateSettings({ continuousVerificationEnabled: value });
      setContinuousVerificationEnabled(value);
      updateUserSetting('continuousVerificationEnabled', value);
      setMessage('Settings saved.');
      if (value) {
        setMessage('Redirecting to capture your face…');
        setTimeout(() => navigate('/verify-face', { replace: true }), 800);
      } else {
        setTimeout(() => setMessage(null), 3000);
      }
    } catch (err) {
      setMessage(err?.message || 'Failed to save. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.cyberGrid} />
      <div className={styles.glowEffect} />
      <div className={styles.card}>
        <div className={styles.titleAccent}>
          <span className={styles.titleAccentLine} />
          <span className={styles.titleAccentLabel}>Configuration</span>
        </div>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.subtitle}>Manage your account and preferences</p>
        {loading ? (
          <p className={styles.loading}>Loading…</p>
        ) : (
          <>
            <div className={styles.setting}>
              <div className={styles.settingLabel}>
                <strong>Continuous identity verification</strong>
                <span className={styles.settingHint}>Camera and behavior monitoring during the session</span>
              </div>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={continuousVerificationEnabled}
                  onChange={handleToggle}
                  disabled={saving}
                  className={styles.toggleInput}
                />
                <span className={styles.toggleSlider} />
              </label>
            </div>
            {message && (
              <p className={message.includes('Failed') || message.includes('Cannot') || message.includes('Session') || message.includes('expired') ? styles.messageError : styles.message}>
                {message}
              </p>
            )}
          </>
        )}
        <p className={styles.back}>
          <Link to="/">Back to dashboard</Link>
        </p>
      </div>
    </div>
  );
}
