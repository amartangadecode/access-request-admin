import type { ComponentProps, ReactNode } from 'react';

export interface InputProps extends Omit<ComponentProps<'input'>, 'children'> {
  /** Always required: the input's accessible name. */
  label: string;
  /** Hide the label visually (still read by screen readers), e.g. a search box with an icon. */
  hideLabel?: boolean;
  /** Decorative leading icon, e.g. a magnifier for search. Hidden from assistive tech. */
  icon?: ReactNode;
}
