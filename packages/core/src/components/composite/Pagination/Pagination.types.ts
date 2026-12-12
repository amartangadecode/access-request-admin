export interface PaginationLabels {
  /** Accessible name of the <nav> landmark, e.g. "Pagination". */
  nav: string;
  first: string;
  previous: string;
  next: string;
  last: string;
  /** Label of the page-size select, e.g. "Rows per page". */
  pageSize: string;
  /** Visible range text, e.g. (26, 50, 112) → "26–50 of 112". `from` and `to` are 0 when total is 0. */
  range: (from: number, to: number, total: number) => string;
}

export interface PaginationProps {
  /** 1-based. */
  page: number;
  pageSize: number;
  /** Total matching items across all pages, as reported by the server. */
  total: number;
  onPageChange: (page: number) => void;
  /** Renders a page-size select when both are provided. */
  pageSizeOptions?: number[];
  onPageSizeChange?: (pageSize: number) => void;
  labels: PaginationLabels;
  /** Disables every control, e.g. while a page is loading. */
  disabled?: boolean;
}
