import type { ReactNode } from 'react';

export type SortDirection = 'asc' | 'desc';

export interface SortState<ColumnId extends string = string> {
  /** A `Column.id`. */
  columnId: ColumnId;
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

export interface TableSelection<T> {
  selectedIds: ReadonlySet<string>;
  onChange: (selectedIds: ReadonlySet<string>) => void;
  /** Rows failing this get a disabled checkbox (e.g. already decided). Default: all selectable. */
  isSelectable?: (row: T) => boolean;
  /** Accessible name of a row's checkbox, e.g. "Select AR-20518". */
  rowLabel: (row: T) => string;
  /** Accessible name of the header checkbox, e.g. "Select all on this page". */
  allLabel: string;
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
  /** Adds a checkbox column. Select-all covers the selectable rows on this page only. */
  selection?: TableSelection<T>;
  /** Row spacing. 'compact' fits more rows on screen for scanning. Default 'comfortable'. */
  density?: 'comfortable' | 'compact';
}
