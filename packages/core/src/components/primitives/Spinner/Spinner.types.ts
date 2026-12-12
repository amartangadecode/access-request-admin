import type { ComponentPropsWithoutRef } from 'react';

export type SpinnerSize = 'sm' | 'md' | 'lg';

export interface SpinnerProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  /** What is loading, e.g. "Loading requests". Read by screen readers; visible with showLabel. */
  label: string;
  showLabel?: boolean;
  /** Where a visible label sits: beside the spinner (default) or under it, for page/panel loading states. */
  labelPosition?: 'end' | 'below';
  size?: SpinnerSize;
}
