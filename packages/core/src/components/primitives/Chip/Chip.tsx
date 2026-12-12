import type { ReactNode } from 'react';
import { cx } from '../../../utils/cx';
import styles from './Chip.module.css';
import type { ChipProps } from './Chip.types';

/** Compact toggle button with an optional count, e.g. a quick filter. */
export function Chip({ label, count, pressed, tone = 'neutral', className, type = 'button', ...rest }: ChipProps): ReactNode {
  return (
    <button {...rest} type={type} aria-pressed={pressed} data-tone={tone} className={cx(styles.chip, className)}>
      <span>{label}</span>
      {/* Whitespace keeps the accessible name "Pending 20", not "Pending20"; flex layout ignores it. */}{' '}
      <span className={styles.count}>{count ?? '–'}</span>
    </button>
  );
}
