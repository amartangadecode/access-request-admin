import { useEffect, type ReactNode } from 'react';
import utilities from '../../../design-system/utilities.module.css';
import { nextQuery, type QueryChange } from '../../../hooks/tableQuery';
import { Button } from '../../Button/Button';
import { Filter } from '../../Filter/Filter';
import { Pagination } from '../../Pagination/Pagination';
import { pageRange } from '../../Pagination/pageRange';
import { Skeleton } from '../../Skeleton/Skeleton';
import { Spinner } from '../../Spinner/Spinner';
import { Table } from '../../Table/Table';
import type { Column } from '../../Table/Table.types';
import styles from './QueryTable.module.css';
import type { QueryTableProps } from './QueryTable.types';

const MAX_SKELETON_ROWS = 8;

/**
 * Filter + Table + Pagination over a server-side list. Owns the rules that
 * connect them (page resets, loading/empty/error states, result announcement,
 * out-of-range pages) so every screen gets them the same way. Controlled: it
 * never fetches and never reads the URL.
 */
export function QueryTable<T>({
  caption,
  hideCaption,
  columns,
  getRowId,
  filters,
  query,
  onQueryChange,
  list,
  pageSizeOptions,
  labels,
  actions,
  activeRowId,
  density,
  onRowClick,
  skeletonRows,
}: QueryTableProps<T>): ReactNode {
  const { data, status, refetch } = list;
  const loading = status === 'loading';
  const change = (c: QueryChange) => onQueryChange(nextQuery(query, c));
  const clearFilters = () => change({ type: 'filters', filters: {} });
  const hasFilters = Object.values(query.filters).some((v) => v !== undefined);

  // The list shrank under us (e.g. another admin decided items): jump to the last real page.
  useEffect(() => {
    if (status !== 'success' || !data || data.rows.length > 0 || data.total === 0) return;
    const { lastPage } = pageRange(query.page, query.pageSize, data.total);
    if (query.page > lastPage) onQueryChange({ ...query, page: lastPage });
  }, [status, data, query, onQueryChange]);

  const tableProps = {
    caption,
    hideCaption,
    density,
    sort: query.sort,
    onSort: (sort: (typeof query)['sort']) => change({ type: 'sort', sort }),
  };

  let body: ReactNode;
  if (!data && loading) {
    // First load: placeholder rows in the real columns, so nothing jumps when data arrives.
    const count = skeletonRows ?? Math.min(query.pageSize, MAX_SKELETON_ROWS);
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
      />
    );
  } else if (status === 'error') {
    body = (
      <>
        <Table {...tableProps} columns={columns} rows={[]} getRowId={getRowId} />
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
        <Table {...tableProps} columns={columns} rows={rows} getRowId={getRowId} activeRowId={activeRowId} onRowClick={onRowClick} />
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
              values={query.filters}
              onChange={(values) => change({ type: 'filters', filters: values })}
              onReset={clearFilters}
              resetLabel={labels.resetFilters}
            />
          </div>
        )}
        <div className={styles.toolbarEnd}>
          <span className={styles.status}>
            <span className={styles.spinnerSlot} data-hidden={loading ? undefined : ''}>
              {/* The result announcement below speaks for loading; the spinner stays silent. */}
              <Spinner size="sm" label={labels.loading} role={undefined} aria-hidden="true" />
            </span>
            {data && <span aria-hidden="true">{labels.results(data.total)}</span>}
          </span>
          {actions}
        </div>
      </div>

      {/* Always mounted so screen readers hear each new result count. */}
      <p role="status" className={utilities.visuallyHidden}>
        {status === 'success' && data ? labels.results(data.total) : ''}
      </p>

      <div className={styles.body} aria-busy={loading} data-stale={loading && data ? '' : undefined}>
        {body}
      </div>

      <Pagination
        page={query.page}
        pageSize={query.pageSize}
        total={data?.total ?? 0}
        onPageChange={(page) => change({ type: 'page', page })}
        pageSizeOptions={pageSizeOptions}
        onPageSizeChange={(pageSize) => change({ type: 'pageSize', pageSize })}
        // Before the first result there is no range to state; keep the slot, show nothing.
        labels={data ? labels.pagination : { ...labels.pagination, range: () => '' }}
        disabled={loading || status === 'error'}
      />
    </div>
  );
}
