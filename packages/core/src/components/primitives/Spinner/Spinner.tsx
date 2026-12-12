import type { ReactNode } from 'react';
import utilities from '../../../design-system/utilities.module.css';
import { cx } from '../../../utils/cx';
import styles from './Spinner.module.css';
import type { SpinnerProps } from './Spinner.types';

/**
 * Indeterminate activity indicator. A polite status by default, so screen
 * readers hear the label once; pass role={undefined} when another live region
 * already announces the outcome.
 */
export function Spinner({
  label,
  showLabel = false,
  labelPosition = 'end',
  size = 'md',
  className,
  ...rest
}: SpinnerProps): ReactNode {
  return (
    <span role="status" {...rest} className={cx(styles.root, className)} data-size={size} data-label-position={labelPosition}>
      <svg className={styles.ring} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
        <circle className={styles.track} cx="12" cy="12" r="9" strokeWidth="3" />
        <path className={styles.arc} d="M12 3a9 9 0 0 1 9 9" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className={showLabel ? undefined : utilities.visuallyHidden}>{label}</span>
    </span>
  );
}
