import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import styles from './Register.module.css';

export default function Register() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [continuousVerificationEnabled, setContinuousVerificationEnabled] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.register(username, password, continuousVerificationEnabled);
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.cyberGrid} />
      <div className={styles.glowTopRight} />
      <div className={styles.glowBottomLeft} />

      <header className={styles.header}>
        <div className={styles.logoWrap}>
          <img src="/assets/logo.svg" alt="" className={styles.logoIcon} />
          <span className={styles.logoText}>SmartScreenShield</span>
        </div>
        <div className={styles.headerRight}>
          <div className={styles.statusCol}>
            <span className={styles.statusLabel}>System Status</span>
            <span className={styles.statusValue}>
              <span className={styles.statusDot} />
              Encrypted
            </span>
          </div>
          <div className={styles.avatarRing}>
            <div className={styles.avatarInner}>
              <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>person</span>
            </div>
          </div>
        </div>
      </header>

      <main className={styles.mainContent}>
        <div className={styles.card}>
          <div className={styles.titleSection}>
            <div className={styles.titleAccent}>
              <span className={styles.titleAccentLine} />
              <span className={styles.titleAccentText}>Node Initialization</span>
            </div>
            <h1 className={styles.titleMain}>Create Operator Account</h1>
            <p className={styles.titleSub}>Authorize secure node access for system monitoring.</p>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.fieldGroup}>
              <label className={styles.label}>
                <span className={`material-symbols-outlined ${styles.labelIcon}`}>person</span>
                Username
              </label>
              <input
                type="text"
                placeholder="Enter operator ID (e.g. OP-8829)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={styles.input}
                autoComplete="username"
                required
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>
                <span className={`material-symbols-outlined ${styles.labelIcon}`}>lock</span>
                Security Credentials
              </label>
              <div className={styles.passwordWrap}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={styles.input}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className={styles.togglePasswordBtn}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <span className="material-symbols-outlined">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div className={styles.checkboxWrap}>
              <label className={styles.checkboxLabel}>
                <div className={styles.checkboxBox}>
                  <input
                    type="checkbox"
                    checked={continuousVerificationEnabled}
                    onChange={(e) => setContinuousVerificationEnabled(e.target.checked)}
                    className={styles.checkbox}
                  />
                  <span className={`material-symbols-outlined ${styles.checkIcon}`}>check</span>
                </div>
                <div>
                  <p className={styles.checkboxTextPrimary}>Enable continuous identification verification</p>
                  <p className={styles.checkboxTextSecondary}>
                    Camera + behavior monitoring required for High-Security clearance
                  </p>
                </div>
              </label>
            </div>

            {error && <p className={styles.error}>{error}</p>}

            <div className={styles.actionSection}>
              <button type="submit" className={styles.submitBtn} disabled={loading}>
                <span className="material-symbols-outlined">shield_person</span>
                {loading ? 'Creating Account…' : 'REGISTER FOR CREDENTIALS'}
              </button>

              <div className={styles.divider}>
                <div className={styles.dividerLine} />
                <span className={styles.dividerText}>Authentication</span>
                <div className={styles.dividerLine} />
              </div>

              <Link to="/login" className={styles.signinLink}>
                Already have an account? <span className={styles.signinAccent}>Sign In</span>
              </Link>
            </div>
          </form>

          <div className={styles.securityTag}>
            <span className="material-symbols-outlined" style={{ fontSize: '0.75rem' }}>verified_user</span>
            AES-256 Quantum Shield Active
          </div>
        </div>
      </main>

      <footer className={styles.footer}>
        &copy; 2026 SmartScreenShield Security Systems. All Rights Reserved. Node: 0x82...F92
      </footer>
    </div>
  );
}
