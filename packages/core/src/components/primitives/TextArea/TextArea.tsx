import { useId, type ReactNode } from 'react';
import utilities from '../../../design-system/utilities.module.css';
import { cx } from '../../../utils/cx';
import styles from './TextArea.module.css';
import type { TextAreaProps } from './TextArea.types';

export function TextArea({ label, hideLabel = false, description, error, id, className, ...rest }: TextAreaProps): ReactNode {
  const baseId = useId();
  const fieldId = id ?? baseId;
  const descriptionId = `${fieldId}-description`;
  const errorId = `${fieldId}-error`;
  const describedBy = [description && descriptionId, error && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={fieldId} className={hideLabel ? utilities.visuallyHidden : styles.label}>
        {label}
      </label>
      {description && (
        <p id={descriptionId} className={styles.description}>
          {description}
        </p>
      )}
      <textarea
        {...rest}
        id={fieldId}
        className={styles.textarea}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
      <p id={errorId} className={styles.error}>
        {error}
      </p>
    </div>
  );
}
