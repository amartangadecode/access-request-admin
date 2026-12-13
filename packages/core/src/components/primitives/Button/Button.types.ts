import type { ComponentProps } from 'react';

export type ButtonVariant = 'primary' | 'secondary';

export interface ButtonProps extends ComponentProps<'button'> {
  /** primary: the main action in a view. secondary: everything else. */
  variant?: ButtonVariant;
  /**
   * Work in progress (e.g. submitting): a spinner over the label, which keeps
   * the button's width; disabled and aria-busy, with the same accessible name.
   */
  loading?: boolean;
}
