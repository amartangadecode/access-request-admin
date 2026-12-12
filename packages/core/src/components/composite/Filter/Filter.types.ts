import type { ReactNode } from 'react';
import type { SelectOption } from '../../primitives/Select/Select.types';

export const FILTER_KIND = { SEARCH: 'search', SELECT: 'select' } as const;

interface FieldBase {
  /** Stable id; the key in `values` (typically the API query param name). */
  id: string;
  /** The control's accessible name; shown above it unless hideLabel. */
  label: string;
  hideLabel?: boolean;
}

export interface SearchField extends FieldBase {
  kind: typeof FILTER_KIND.SEARCH;
  placeholder?: string;
  /** Decorative leading icon. */
  icon?: ReactNode;
  /** Quiet period after typing before the value is emitted. Default 300 ms. */
  debounceMs?: number;
}

export interface SelectField extends FieldBase {
  kind: typeof FILTER_KIND.SELECT;
  /** An option with value "" means "not filtered" and is emitted as undefined. */
  options: SelectOption[];
}

export type FilterField = SearchField | SelectField;

/** Applied filter values by field id; undefined = not filtered. */
export type FilterValues = Record<string, string | undefined>;

export interface FilterChange {
  id: string;
  value: string | undefined;
}

export interface FilterProps {
  /** Accessible name of the search landmark, e.g. "Filter requests". */
  label: string;
  fields: FilterField[];
  /** Controlled applied values; pass previously selected values to prepopulate. */
  values: FilterValues;
  /**
   * Called on every applied change (search after its debounce) with the full
   * next values and the change that caused it. Not called on mount.
   */
  onChange: (values: FilterValues, change: FilterChange) => void;
  /** Renders a reset button, enabled only while a filter is set. Both are needed to render it. */
  onReset?: () => void;
  resetLabel?: string;
}
