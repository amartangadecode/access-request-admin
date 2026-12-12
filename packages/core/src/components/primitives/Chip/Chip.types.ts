import type { ComponentProps, ReactNode } from 'react';

export interface ChipProps extends Omit<ComponentProps<'button'>, 'children'> {
  label: ReactNode;
  /** Shown after the label as a small badge; omit for a plain chip. */
  count?: number;
  /** A toggle: marks the chip as the active view (aria-pressed). */
  pressed?: boolean;
  /** Colors the count, or (without a count) shows a dot before the label. */
  tone?: 'neutral' | 'danger' | 'warning';
}
