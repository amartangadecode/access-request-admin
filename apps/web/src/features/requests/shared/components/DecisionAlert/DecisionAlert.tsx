import styles from './DecisionAlert.module.css';
import type { DecisionAlertProps } from './DecisionAlert.types';

/** A message inside a decision dialog: why it wasn't saved, or what changed. */
export function DecisionAlert({ tone, title, children }: DecisionAlertProps) {
  return (
    <div className={styles.alert} data-tone={tone} role="alert">
      {title && <p className={styles.alertTitle}>{title}</p>}
      <p>{children}</p>
    </div>
  );
}
