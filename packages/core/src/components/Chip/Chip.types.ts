import type { ComponentProps, ReactNode } from 'react';

export interface ChipProps extends Omit<ComponentProps<'button'>, 'children'> {
  label: ReactNode;
  /** Shown after the label; undefined while unknown (renders a placeholder of stable width). */
  count?: number;
  /** A toggle: marks the chip as the active view (aria-pressed). */
  pressed?: boolean;
  tone?: 'neutral' | 'danger' | 'warning';
}
