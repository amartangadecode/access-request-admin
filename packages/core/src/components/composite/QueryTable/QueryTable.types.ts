import type { ReactNode } from 'react';
import type { ServerList } from '../../../hooks/useServerList';
import type { TableQuery } from '../../../hooks/tableQuery';
import type { FilterField } from '../../Filter/Filter.types';
import type { PaginationLabels } from '../../Pagination/Pagination.types';
import type { Column } from '../../Table/Table.types';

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
  /** Controlled query, e.g. from useTableQuery. */
  query: TableQuery;
  /** Receives the next full query; page resets are already applied. */
  onQueryChange: (query: TableQuery) => void;
  /** The current page's data and status, e.g. from useServerList. */
  list: ServerList<T>;
  pageSizeOptions?: number[];
  labels: QueryTableLabels;
  /** Slot beside the result count, e.g. bulk actions. */
  actions?: ReactNode;
  /** Whole-row click (mouse convenience), passed to the table. */
  onRowClick?: (row: T) => void;
  /** Row spacing, passed to the table. */
  density?: 'comfortable' | 'compact';
  /** Row highlighted as open elsewhere (e.g. in a detail panel). */
  activeRowId?: string;
  /** Placeholder rows on first load. Default: page size, at most 8. */
  skeletonRows?: number;
}
