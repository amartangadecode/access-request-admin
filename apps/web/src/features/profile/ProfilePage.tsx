import { useServices } from '../../app/services';
import styles from './ProfilePage.module.css';

/** The signed-in user's profile. */
export function ProfilePage() {
  const { currentUser } = useServices();
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Profile</h1>
      <dl className={styles.card}>
        <dt>Name</dt>
        <dd>{currentUser.name}</dd>
        <dt>Role</dt>
        <dd>{currentUser.role}</dd>
      </dl>
    </div>
  );
}
