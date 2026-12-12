import { useEffect, type ReactNode } from 'react';
import utilities from '../../../design-system/utilities.module.css';
import { Button } from '../../primitives/Button/Button';
import { Filter } from '../Filter/Filter';
import { Pagination } from '../Pagination/Pagination';
import { pageRange } from '../Pagination/pageRange';
import { Skeleton } from '../../primitives/Skeleton/Skeleton';
import { Spinner } from '../../primitives/Spinner/Spinner';
import { Table } from '../../primitives/Table/Table';
import type { Column } from '../../primitives/Table/Table.types';
import styles from './QueryTable.module.css';
import { LIST_STATUS, QUERY_CHANGE, type QueryTableProps } from './QueryTable.types';

const MAX_SKELETON_ROWS = 8;

/**
 * Filter + Table + Pagination over a server-side list, with the loading,
 * empty and error states and the result announcement. Fully controlled: it
 * shows `state` and `list`, reports user changes through `onChange`, and
 * never fetches, reads the URL or decides the next state.
 */
export function QueryTable<T>({
  caption,
  hideCaption,
  columns,
  getRowId,
  filters,
  state,
  onChange,
  list,
  pageSizeOptions,
  labels,
  actions,
  activeRowId,
  density,
  onRowClick,
  selection,
  skeletonRows,
}: QueryTableProps<T>): ReactNode {
  const { data, status, refetch } = list;
  const loading = status === LIST_STATUS.LOADING;
  const clearFilters = () => onChange({ type: QUERY_CHANGE.FILTERS, filters: {} });
  const hasFilters = Object.values(state.filters).some((v) => v !== undefined);

  // The list shrank under us (e.g. another admin decided items): ask for the last real page.
  useEffect(() => {
    if (status !== LIST_STATUS.SUCCESS || !data || data.rows.length > 0 || data.total === 0) return;
    const { lastPage } = pageRange(state.page, state.pageSize, data.total);
    if (state.page > lastPage) onChange({ type: QUERY_CHANGE.PAGE, page: lastPage });
  }, [status, data, state.page, state.pageSize, onChange]);

  const tableProps = {
    caption,
    hideCaption,
    density,
    sort: state.sort,
    onSort: (sort: (typeof state)['sort']) => onChange({ type: QUERY_CHANGE.SORT, sort }),
  };

  // Placeholder tables (first load, error) keep the checkbox column so nothing shifts when rows arrive.
  const inertSelection = selection && {
    selectedIds: new Set<string>(),
    onChange: () => {},
    isSelectable: () => false,
    rowLabel: () => labels.loading,
    allLabel: selection.allLabel,
  };

  let body: ReactNode;
  if (!data && loading) {
    // First load: placeholder rows in the real columns, so nothing jumps when data arrives.
    const count = skeletonRows ?? Math.min(state.pageSize, MAX_SKELETON_ROWS);
    const placeholderColumns: Column<number>[] = columns.map((column) => ({
      ...column,
      cell: () => <Skeleton width="70%" />,
    }));
    body = (
      <Table
        {...tableProps}
        columns={placeholderColumns}
        rows={Array.from({ length: count }, (_, i) => i)}
        getRowId={String}
        selection={inertSelection}
      />
    );
  } else if (status === LIST_STATUS.ERROR) {
    body = (
      <>
        <Table {...tableProps} columns={columns} rows={[]} getRowId={getRowId} selection={inertSelection} />
        <div className={styles.panel} data-tone="danger" role="alert">
          <p className={styles.panelTitle}>{labels.errorTitle}</p>
          {labels.errorDescription && <p className={styles.panelText}>{labels.errorDescription}</p>}
          <Button className={styles.panelAction} variant="primary" onClick={refetch}>
            {labels.retry}
          </Button>
        </div>
      </>
    );
  } else {
    const rows = data?.rows ?? [];
    body = (
      <>
        <Table
          {...tableProps}
          columns={columns}
          rows={rows}
          getRowId={getRowId}
          activeRowId={activeRowId}
          onRowClick={onRowClick}
          selection={selection}
        />
        {rows.length === 0 && !loading && (
          <div className={styles.panel}>
            <p className={styles.panelTitle}>{labels.emptyTitle}</p>
            {labels.emptyDescription && <p className={styles.panelText}>{labels.emptyDescription}</p>}
            {hasFilters && (
              <Button className={styles.panelAction} onClick={clearFilters}>
                {labels.resetFilters}
              </Button>
            )}
          </div>
        )}
      </>
    );
  }

  return (
    <div className={styles.root}>
      <div className={styles.toolbar}>
        {filters && filters.length > 0 && (
          <div className={styles.filter}>
            <Filter
              label={labels.filter}
              fields={filters}
              values={state.filters}
              onChange={(values) => onChange({ type: QUERY_CHANGE.FILTERS, filters: values })}
              onReset={clearFilters}
              resetLabel={labels.resetFilters}
            />
          </div>
        )}
        <div className={styles.toolbarEnd}>
          <span className={styles.status}>
            <span className={styles.spinnerSlot} data-hidden={loading ? undefined : ''}>
              {/* The result announcement below speaks for loading; the spinner stays silent. */}
              {/* biome-ignore lint/a11y/useValidAriaRole: role={undefined} is the Spinner's documented opt-out from being a live region. */}
              <Spinner size="sm" label={labels.loading} role={undefined} aria-hidden="true" />
            </span>
            {data && <span aria-hidden="true">{labels.results(data.total)}</span>}
          </span>
          {actions}
        </div>
      </div>

      {/* Always mounted so screen readers hear each new result count. */}
      <p role="status" className={utilities.visuallyHidden}>
        {status === LIST_STATUS.SUCCESS && data ? labels.results(data.total) : ''}
      </p>

      <div className={styles.body} aria-busy={loading} data-stale={loading && data ? '' : undefined}>
        {body}
      </div>

      <Pagination
        page={state.page}
        pageSize={state.pageSize}
        total={data?.total ?? 0}
        onPageChange={(page) => onChange({ type: QUERY_CHANGE.PAGE, page })}
        pageSizeOptions={pageSizeOptions}
        onPageSizeChange={(pageSize) => onChange({ type: QUERY_CHANGE.PAGE_SIZE, pageSize })}
        // Before the first result there is no range to state; keep the slot, show nothing.
        labels={data ? labels.pagination : { ...labels.pagination, range: () => '' }}
        disabled={loading || status === LIST_STATUS.ERROR}
      />
    </div>
  );
}
