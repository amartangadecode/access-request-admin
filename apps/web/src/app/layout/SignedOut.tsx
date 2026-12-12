import { Link } from 'react-router';
import { Brand } from './AppSideNav';
import styles from './SignedOut.module.css';

/**
 * Shown after Log out, outside the app shell. With a real identity provider,
 * Log out would end the session there first (OIDC end-session) and redirect here.
 */
export function SignedOut() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <Brand />
        <h1>You have logged out</h1>
        <p>Your session has ended.</p>
        <Link to="/requests" className={styles.signInLink}>
          Log in again
        </Link>
      </div>
    </main>
  );
}
