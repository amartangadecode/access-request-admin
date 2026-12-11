import type { MouseEvent, ReactNode } from 'react';
import utilities from '../../design-system/utilities.module.css';
import styles from './Table.module.css';
import type { Column, SortState, TableProps } from './Table.types';

const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const;

/** Unsorted column → its first direction; the sorted column → the opposite direction. */
export function nextSort<T>(column: Column<T>, current: SortState | undefined): SortState {
  if (current?.columnId === column.id) {
    return { columnId: column.id, direction: current.direction === 'asc' ? 'desc' : 'asc' };
  }
  return { columnId: column.id, direction: column.firstSortDirection ?? 'asc' };
}

export function Table<T>({
  caption,
  hideCaption = false,
  columns,
  rows,
  getRowId,
  sort,
  onSort,
  activeRowId,
  density = 'comfortable',
  onRowClick,
}: TableProps<T>): ReactNode {
  const handleRowClick = (row: T) => (event: MouseEvent<HTMLTableRowElement>) => {
    if (!onRowClick) return;
    // The element clicked handles itself (a link, a button, a checkbox…).
    if ((event.target as Element).closest('a, button, input, select, textarea, label')) return;
    // Releasing a drag-select is not a click on the row.
    if (window.getSelection()?.toString()) return;
    onRowClick(row);
  };

  return (
    // Focusable and named so keyboard users can scroll it when it overflows.
    <div className={styles.scroll} role="region" aria-label={caption} tabIndex={0}>
      <table className={styles.table} data-density={density}>
        <caption className={hideCaption ? utilities.visuallyHidden : styles.caption}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => {
              const sortable = column.sortable && onSort;
              const direction = sort?.columnId === column.id ? sort.direction : undefined;
              return (
                <th
                  key={column.id}
                  scope="col"
                  className={styles.th}
                  data-align={column.align}
                  aria-sort={direction ? ARIA_SORT[direction] : undefined}
                  style={column.width ? { width: column.width } : undefined}
                >
                  {sortable ? (
                    <button type="button" className={styles.sortButton} onClick={() => onSort(nextSort(column, sort))}>
                      {column.header}
                      <SortIcon />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={getRowId(row)}
              className={styles.row}
              data-clickable={onRowClick ? '' : undefined}
              onClick={onRowClick ? handleRowClick(row) : undefined}
              aria-current={activeRowId !== undefined && getRowId(row) === activeRowId ? 'true' : undefined}
            >
              {columns.map((column) => (
                <td key={column.id} className={styles.td} data-align={column.align}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Both arrows always drawn; the active one is highlighted via the th's aria-sort. */
function SortIcon(): ReactNode {
  return (
    <svg className={styles.sortIcon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path className={styles.up} d="M8 2.5 11.5 6.5h-7z" fill="currentColor" />
      <path className={styles.down} d="M8 13.5 4.5 9.5h7z" fill="currentColor" />
    </svg>
  );
}
