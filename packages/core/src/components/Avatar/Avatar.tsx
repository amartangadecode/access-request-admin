import type { ReactNode } from 'react';
import styles from './Avatar.module.css';
import type { AvatarProps } from './Avatar.types';
import { initials } from './initials';

/**
 * Initials in a circle. Purely visual (aria-hidden): place the name as text
 * next to it, visible or visually hidden, so it is what gets announced.
 */
export function Avatar({ name, size = 'md' }: AvatarProps): ReactNode {
  return (
    <span className={styles.avatar} data-size={size} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
