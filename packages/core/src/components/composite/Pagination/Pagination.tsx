import type { ReactNode } from 'react';
import { Button } from '../../primitives/Button/Button';
import { Select } from '../../primitives/Select/Select';
import styles from './Pagination.module.css';
import type { PaginationProps } from './Pagination.types';
import { pageRange } from './pageRange';

const ICONS = {
  first: 'M11.5 4 7.5 8l4 4M4.5 4v8',
  previous: 'M10 4 6 8l4 4',
  next: 'M6 4l4 4-4 4',
  last: 'M4.5 4l4 4-4 4M11.5 4v8',
} as const;

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  labels,
  disabled = false,
}: PaginationProps): ReactNode {
  const { from, to, lastPage } = pageRange(page, pageSize, total);
  const atStart = page <= 1;
  const atEnd = page >= lastPage;

  // Always rendered, disabled at the edges, so the controls never move.
  const navButton = (kind: keyof typeof ICONS, target: number, blocked: boolean) => (
    <Button
      className={styles.navButton}
      aria-label={labels[kind]}
      disabled={disabled || blocked}
      onClick={() => onPageChange(target)}
    >
      <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d={ICONS[kind]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Button>
  );

  return (
    <nav aria-label={labels.nav} className={styles.root}>
      {pageSizeOptions && onPageSizeChange ? (
        <Select
          className={styles.pageSize}
          label={labels.pageSize}
          options={pageSizeOptions.map((size) => ({ value: String(size), label: String(size) }))}
          value={String(pageSize)}
          disabled={disabled}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        />
      ) : (
        <span />
      )}
      <div className={styles.end}>
        <span className={styles.range}>{labels.range(from, to, total)}</span>
        <div className={styles.buttons}>
          {navButton('first', 1, atStart)}
          {navButton('previous', page - 1, atStart)}
          {navButton('next', page + 1, atEnd)}
          {navButton('last', lastPage, atEnd)}
        </div>
      </div>
    </nav>
  );
}
