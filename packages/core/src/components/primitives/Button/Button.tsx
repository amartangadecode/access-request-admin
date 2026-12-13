import type { ReactNode } from 'react';
import { cx } from '../../../utils/cx';
import styles from './Button.module.css';
import type { ButtonProps } from './Button.types';

export function Button({
  variant = 'secondary',
  type = 'button',
  loading = false,
  disabled,
  className,
  children,
  ...rest
}: ButtonProps): ReactNode {
  // type defaults to "button" so a Button never submits a form by accident.
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-variant={variant}
      data-loading={loading || undefined}
      className={cx(styles.button, className)}
    >
      <span className={styles.label}>{children}</span>
    </button>
  );
}
