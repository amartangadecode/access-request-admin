import type { ComponentProps } from 'react';

export interface TextAreaProps extends Omit<ComponentProps<'textarea'>, 'children'> {
  label: string;
  hideLabel?: boolean;
  /** Help text under the label, linked via aria-describedby. */
  description?: string;
  /** Error message; marks the field invalid and is linked via aria-describedby. */
  error?: string;
}
