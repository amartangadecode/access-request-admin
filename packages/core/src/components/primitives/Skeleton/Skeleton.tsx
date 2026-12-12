import type { ReactNode } from 'react';
import { cx } from '../../../utils/cx';
import styles from './Skeleton.module.css';
import type { SkeletonProps } from './Skeleton.types';

/**
 * Placeholder shaped like content that hasn't arrived. Purely visual: the
 * surrounding region carries aria-busy and the loading announcement.
 */
export function Skeleton({ width, height, className }: SkeletonProps): ReactNode {
  return <span aria-hidden="true" className={cx(styles.skeleton, className)} style={{ width, height }} />;
}
