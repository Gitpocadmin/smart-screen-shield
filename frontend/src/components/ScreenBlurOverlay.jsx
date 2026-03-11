import { useScreenSecurity } from '../contexts/ScreenSecurityContext';
import styles from './ScreenBlurOverlay.module.css';

const AUTO_RECOVERABLE_REASONS = [
  'Multiple faces detected',
  'Unknown person detected',
  'No face detected — operator may have left',
  'Photo or screen detected — not a real face',
];

export default function ScreenBlurOverlay() {
  const { isBlurred, reason, clearBlur } = useScreenSecurity();

  if (!isBlurred) return null;

  const isAutoRecoverable = AUTO_RECOVERABLE_REASONS.includes(reason);

  return (
    <div className={styles.overlay} role="alert" aria-live="polite">
      <div className={styles.backdrop} />
      <div className={styles.content}>
        <div className={styles.icon} aria-hidden="true">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </div>
        <h2 className={styles.title}>Screen Protected</h2>
        <p className={styles.reason}>{reason}</p>

        {isAutoRecoverable ? (
          <>
            <div className={styles.spinnerWrap}>
              <span className={styles.spinner} />
            </div>
            <p className={styles.hint}>
              Monitoring in progress — the screen will unlock automatically when only the authorized operator is detected.
            </p>
          </>
        ) : (
          <>
            <p className={styles.hint}>Click Continue when you're ready.</p>
            <button type="button" className={styles.continueBtn} onClick={clearBlur}>
              Continue
            </button>
          </>
        )}
      </div>
    </div>
  );
}
