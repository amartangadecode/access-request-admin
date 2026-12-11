import type { ReactNode } from 'react';

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  /** A `Column.id`. */
  columnId: string;
  direction: SortDirection;
}

export interface Column<T> {
  /** Stable id, unique within the table; also the id reported in `onSort`. */
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** Any CSS width, e.g. `'12rem'` or `'20%'`. */
  width?: string;
  align?: 'start' | 'center' | 'end';
  /** Makes the header a sort button (needs `onSort` on the table). */
  sortable?: boolean;
  /** Direction applied on the first click. Default `'asc'`; dates usually want `'desc'`. */
  firstSortDirection?: SortDirection;
}

export interface TableProps<T> {
  /** Accessible name of the table. */
  caption: string;
  /** Hide the caption visually (still read by screen readers), e.g. when a page heading already says it. */
  hideCaption?: boolean;
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /**
   * Controlled sort. The table never reorders rows: it shows this state and
   * reports clicks through `onSort`; the caller sorts (or fetches).
   */
  sort?: SortState;
  /**
   * Called when a sortable header is activated. An unsorted column gets its
   * first direction; the sorted column toggles asc/desc.
   */
  onSort?: (sort: SortState) => void;
  /** Highlights one row (e.g. the one open in a detail panel) and marks it aria-current. */
  activeRowId?: string;
  /**
   * Makes the whole row clickable with the mouse. A larger target only: rows
   * are not focusable, so keep a link or button in a cell for keyboard users.
   * Clicks on interactive elements inside the row, or that end a text
   * selection, are ignored.
   */
  onRowClick?: (row: T) => void;
  /** Row spacing. 'compact' fits more rows on screen for scanning. Default 'comfortable'. */
  density?: 'comfortable' | 'compact';
}
