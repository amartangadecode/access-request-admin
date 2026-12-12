import type { ReactNode } from 'react';
import type { FilterField, FilterValues } from '../Filter/Filter.types';
import type { PaginationLabels } from '../Pagination/Pagination.types';
import type { Column, SortState, TableSelection } from '../../primitives/Table/Table.types';

/**
 * What the table currently shows. The app owns it (e.g. in the URL) and
 * narrows the two parts that vary per screen: its filters and its sort keys.
 */
export interface QueryTableState<Filters extends FilterValues = FilterValues, SortKey extends string = string> {
  filters: Filters;
  sort: SortState<SortKey>;
  /** 1-based. */
  page: number;
  pageSize: number;
}

/**
 * What the user asked to change. QueryTable only reports it; the app decides
 * the next state (e.g. going back to page 1 when filters change).
 */
export const QUERY_CHANGE = { FILTERS: 'filters', SORT: 'sort', PAGE: 'page', PAGE_SIZE: 'pageSize' } as const;

export type QueryTableChange =
  | { type: typeof QUERY_CHANGE.FILTERS; filters: FilterValues }
  | { type: typeof QUERY_CHANGE.SORT; sort: SortState }
  | { type: typeof QUERY_CHANGE.PAGE; page: number }
  | { type: typeof QUERY_CHANGE.PAGE_SIZE; pageSize: number };

/** One page of data, mapped by the app from its data layer. */
export interface ListResult<T> {
  rows: T[];
  total: number;
}

export const LIST_STATUS = { LOADING: 'loading', SUCCESS: 'success', ERROR: 'error' } as const;
export type ListStatus = (typeof LIST_STATUS)[keyof typeof LIST_STATUS];

export interface ListState<T> {
  /** Last successful page; kept while the next one loads so rows never vanish. */
  data: ListResult<T> | undefined;
  /** 'loading' with data = refreshing (rows dimmed); without data = first load (skeleton). */
  status: ListStatus;
  error?: unknown;
  /** Re-runs the current query, e.g. from a Retry button. */
  refetch: () => void;
}

export interface QueryTableLabels {
  /** Name of the filter's search landmark. */
  filter: string;
  /** "Clear filters": in the filter bar and in the empty state. */
  resetFilters: string;
  /** Spinner label while a page loads. */
  loading: string;
  /** Visible and announced after each load, e.g. 112 → "112 results". */
  results: (total: number) => string;
  emptyTitle: string;
  emptyDescription?: string;
  errorTitle: string;
  errorDescription?: string;
  retry: string;
  pagination: PaginationLabels;
}

export interface QueryTableProps<T> {
  caption: string;
  hideCaption?: boolean;
  columns: Column<T>[];
  getRowId: (row: T) => string;
  filters?: FilterField[];
  /** Controlled: what to show. */
  state: QueryTableState;
  /** Reports what the user changed; the app computes and passes back the next state. */
  onChange: (change: QueryTableChange) => void;
  /** The current page's data and status. */
  list: ListState<T>;
  pageSizeOptions?: number[];
  labels: QueryTableLabels;
  /** Slot beside the result count, e.g. bulk actions. */
  actions?: ReactNode;
  /** Row selection (e.g. for bulk actions), passed to the table. */
  selection?: TableSelection<T>;
  /** Whole-row click (mouse convenience), passed to the table. */
  onRowClick?: (row: T) => void;
  /** Row spacing, passed to the table. */
  density?: 'comfortable' | 'compact';
  /** Row highlighted as open elsewhere (e.g. in a detail panel). */
  activeRowId?: string;
  /** Placeholder rows on first load. Default: page size, at most 8. */
  skeletonRows?: number;
}
