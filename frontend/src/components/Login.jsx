import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../services/authContext';
import styles from './Login.module.css';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(username, password);
      if (data.continuousVerificationEnabled === false) {
        navigate('/', { replace: true });
      } else {
        navigate('/verify-face', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.cyberGrid} />
      <div className={styles.glowTopLeft} />
      <div className={styles.glowBottomRight} />

      <header className={styles.header}>
        <div className={styles.logoWrap}>
          <img src="/assets/logo.svg" alt="" className={styles.logoIcon} />
          <span className={styles.logoText}>SmartScreenShield</span>
        </div>
        <div className={styles.headerActions}>
          <a href="#" className={styles.headerLink}>System Status</a>
          <button className={styles.headerBtn} type="button">
            <span className="material-symbols-outlined" style={{ fontSize: '0.875rem' }}>help</span>
            Help Center
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.card}>
          <p className={styles.titleSub}>Authentication required for Tier-1 access</p>

          <div className={styles.cardImage}>
            <div className={styles.cardImageOverlay} />
            <div className={styles.cardImageBadge}>
              <span className={styles.badgeDot} />
              Encrypted Tunnel Active
            </div>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.fieldGroup}>
              <label className={styles.label}>Username</label>
              <div className={styles.inputWrap}>
                <span className={`material-symbols-outlined ${styles.inputIcon}`}>alternate_email</span>
                <input
                  type="text"
                  placeholder="username@smartscreenshield.io"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={styles.input}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <div className={styles.labelRow}>
                <label className={styles.label}>Password</label>
                <a href="#" className={styles.forgotLink}>Forgot Access?</a>
              </div>
              <div className={styles.inputWrap}>
                <span className={`material-symbols-outlined ${styles.inputIcon}`}>lock</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${styles.input} ${styles.inputPassword}`}
                  autoComplete="current-password"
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

            <div className={styles.infoBox}>
              <span className={`material-symbols-outlined ${styles.infoIcon}`}>verified_user</span>
              <p className={styles.infoText}>
                SmartScreenShield uses multi-factor biometrics and neural encryption
                to protect your identity in the 2026 digital landscape.
              </p>
            </div>

            {error && <p className={styles.error}>{error}</p>}

            <button type="submit" className={styles.submitBtn} disabled={loading}>
              {loading ? 'Authenticating…' : 'Initiate Secure Session'}
              {!loading && <span className="material-symbols-outlined">login</span>}
            </button>
          </form>

          <div className={styles.footerSection}>
            <p className={styles.registerText}>
              New operator?{' '}
              <Link to="/register" className={styles.registerLink}>Register for Credentials</Link>
            </p>
          </div>

          <p className={styles.hint}>Demo: <code>demo</code> / <code>demo123</code></p>
        </div>
      </main>

      <footer className={styles.pageFooter}>
        <p className={styles.footerText}>
          &copy; 2026 SmartScreenShield Protocol. All Rights Reserved. End-to-End Encryption Enabled.
        </p>
      </footer>
    </div>
  );
}
