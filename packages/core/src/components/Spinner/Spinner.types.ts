import type { ComponentPropsWithoutRef } from 'react';

export type SpinnerSize = 'sm' | 'md' | 'lg';

export interface SpinnerProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  /** What is loading, e.g. "Loading requests". Read by screen readers; visible with showLabel. */
  label: string;
  showLabel?: boolean;
  size?: SpinnerSize;
}
