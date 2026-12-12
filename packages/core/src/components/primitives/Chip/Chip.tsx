import type { ReactNode } from 'react';
import { cx } from '../../../utils/cx';
import styles from './Chip.module.css';
import type { ChipProps } from './Chip.types';

/** Compact toggle button, e.g. a quick filter, with an optional count. */
export function Chip({ label, count, pressed, tone = 'neutral', className, type = 'button', ...rest }: ChipProps): ReactNode {
  return (
    <button {...rest} type={type} aria-pressed={pressed} data-tone={tone} className={cx(styles.chip, className)}>
      {/* Without a count, a non-neutral tone shows as a small dot before the label. */}
      {count === undefined && tone !== 'neutral' && <span className={styles.dot} aria-hidden="true" />}
      <span>{label}</span>
      {count !== undefined && (
        <>
          {/* Whitespace keeps the accessible name "Pending 20", not "Pending20"; flex layout ignores it. */}{' '}
          <span className={styles.count}>{count}</span>
        </>
      )}
    </button>
  );
}
