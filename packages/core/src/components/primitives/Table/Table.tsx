import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import utilities from '../../../design-system/utilities.module.css';
import styles from './Table.module.css';
import type { Column, SortState, TableProps, TableSelection } from './Table.types';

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
  selection,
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
    // biome-ignore lint/a11y/useSemanticElements: a labelled scroll container, not page content; focusable so keyboard users can scroll it (WCAG 2.1.1, axe scrollable-region-focusable).
    // biome-ignore lint/a11y/noNoninteractiveTabindex: same reason: keyboard users must be able to scroll a wide table.
    <div className={styles.scroll} role="region" aria-label={caption} tabIndex={0}>
      <table className={styles.table} data-density={density}>
        <caption className={hideCaption ? utilities.visuallyHidden : styles.caption}>{caption}</caption>
        <thead>
          <tr>
            {selection && (
              <th scope="col" className={`${styles.th} ${styles.selectCell}`}>
                <SelectAll rows={rows} getRowId={getRowId} selection={selection} />
              </th>
            )}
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
              aria-selected={selection ? selection.selectedIds.has(getRowId(row)) : undefined}
            >
              {selection && (
                <td className={`${styles.td} ${styles.selectCell}`}>
                  <input
                    type="checkbox"
                    className={styles.checkbox}
                    aria-label={selection.rowLabel(row)}
                    checked={selection.selectedIds.has(getRowId(row))}
                    disabled={selection.isSelectable ? !selection.isSelectable(row) : false}
                    onChange={(event) => {
                      const next = new Set(selection.selectedIds);
                      if (event.target.checked) next.add(getRowId(row));
                      else next.delete(getRowId(row));
                      selection.onChange(next);
                    }}
                  />
                </td>
              )}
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

/** Header checkbox: all / none of the selectable rows on this page, indeterminate in between. */
function SelectAll<T>({ rows, getRowId, selection }: { rows: T[]; getRowId: (row: T) => string; selection: TableSelection<T> }) {
  const ref = useRef<HTMLInputElement>(null);
  const selectable = rows.filter((row) => (selection.isSelectable ? selection.isSelectable(row) : true)).map(getRowId);
  const selectedCount = selectable.filter((id) => selection.selectedIds.has(id)).length;
  const all = selectable.length > 0 && selectedCount === selectable.length;
  const some = selectedCount > 0 && !all;

  // `indeterminate` exists only as a DOM property.
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = some;
  }, [some]);

  return (
    <input
      ref={ref}
      type="checkbox"
      className={styles.checkbox}
      aria-label={selection.allLabel}
      checked={all}
      disabled={selectable.length === 0}
      onChange={() => {
        const next = new Set(selection.selectedIds);
        for (const id of selectable) {
          if (all) next.delete(id);
          else next.add(id);
        }
        selection.onChange(next);
      }}
    />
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
