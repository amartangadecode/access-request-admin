import type { ReactNode } from 'react';
import { cx } from '../../../utils/cx';
import styles from './Badge.module.css';
import type { BadgeProps } from './Badge.types';

export function Badge({ tone = 'neutral', className, ...rest }: BadgeProps): ReactNode {
  return <span {...rest} data-tone={tone} className={cx(styles.badge, className)} />;
}
