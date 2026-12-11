import type { ComponentProps } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends Omit<ComponentProps<'select'>, 'children' | 'multiple'> {
  /** Always required: the select's accessible name. */
  label: string;
  hideLabel?: boolean;
  /** Rendered in order. An "All" / "Any" choice is just an option the caller passes. */
  options: SelectOption[];
}
