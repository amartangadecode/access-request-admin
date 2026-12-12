import { useId, type ReactNode } from 'react';
import utilities from '../../../design-system/utilities.module.css';
import { cx } from '../../../utils/cx';
import styles from './Input.module.css';
import type { InputProps } from './Input.types';

export function Input({ label, hideLabel = false, icon, id, className, ...rest }: InputProps): ReactNode {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={inputId} className={hideLabel ? utilities.visuallyHidden : styles.label}>
        {label}
      </label>
      <div className={styles.control} data-has-icon={icon ? '' : undefined}>
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
        <input {...rest} id={inputId} className={styles.input} />
      </div>
    </div>
  );
}
