export interface PageRange {
  /** 1-based index of the first item on the page; 0 when there are no items. */
  from: number;
  /** 1-based index of the last item on the page; 0 when there are no items. */
  to: number;
  /** Always at least 1, so "page 1 of 1" holds for an empty result. */
  lastPage: number;
}

export function pageRange(page: number, pageSize: number, total: number): PageRange {
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  if (total <= 0) return { from: 0, to: 0, lastPage };
  // A page past the end (e.g. the data shrank) shows the last page's range.
  const current = Math.min(Math.max(1, page), lastPage);
  const from = (current - 1) * pageSize + 1;
  return { from, to: Math.min(current * pageSize, total), lastPage };
}
