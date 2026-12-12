import type { ComponentProps } from 'react';

export type ButtonVariant = 'primary' | 'secondary';

export interface ButtonProps extends ComponentProps<'button'> {
  /** primary: the main action in a view. secondary: everything else. */
  variant?: ButtonVariant;
}
