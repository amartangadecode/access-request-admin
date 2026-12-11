import { QueryTable, type QueryTableLabels } from '@ara/core/composite/QueryTable';
import { nextQuery, useServerList, useTableQuery } from '@ara/core/hooks';
import type { AccessRequest } from '@ara/contracts/access-requests';
import { useMemo, useState } from 'react';
import { useServices } from '../../app/services';
import { RequestPanel } from './detail/RequestPanel';
import { createRequestsFetcher } from './queue/fetchRequests';
import { QueueOverview } from './queue/QueueOverview';
import { queueColumns } from './queue/queueColumns';
import { PAGE_SIZES, queueFilters, queueQueryConfig } from './queue/queueConfig';
import { useQueueOverview } from './queue/useQueueOverview';
import styles from './RequestsPage.module.css';
import { useSelectedRequest, withSelected } from './useSelectedRequest';

const labels: QueryTableLabels = {
  filter: 'Filter requests',
  resetFilters: 'Clear filters',
  loading: 'Loading requests',
  results: (total) => `${total} ${total === 1 ? 'request' : 'requests'}`,
  emptyTitle: 'No requests match these filters',
  emptyDescription: 'Try another search, or clear the filters to see every request.',
  errorTitle: 'Requests could not be loaded',
  errorDescription: 'The access request service is not responding. Check your connection, then retry.',
  retry: 'Retry',
  pagination: {
    nav: 'Pagination',
    first: 'First page',
    previous: 'Previous page',
    next: 'Next page',
    last: 'Last page',
    pageSize: 'Rows per page',
    range: (from, to, total) => (total === 0 ? 'No requests' : `${from}–${to} of ${total}`),
  },
};

/**
 * The triage dashboard. State map:
 * - URL: filters, search, sort, page, page size, selected request
 * - server: the current page (useServerList) and the open record (useRequest)
 * - local: the decision dialog (its own reducer)
 */
export function RequestsPage() {
  const { accessRequests, queryStorage, now } = useServices();
  const [query, setQuery] = useTableQuery({ ...queueQueryConfig, storage: queryStorage });
  const fetcher = useMemo(() => createRequestsFetcher(accessRequests), [accessRequests]);
  const list = useServerList<AccessRequest>(query, fetcher);
  const [selected, select] = useSelectedRequest(queryStorage);
  // Bumped after each decision so the overview counts refresh with the queue.
  const [decisions, setDecisions] = useState(0);
  const overview = useQueueOverview(accessRequests, decisions);

  const columns = useMemo(
    () =>
      queueColumns({
        now,
        hrefFor: (id) => `?${withSelected(queryStorage.get(), id)}`,
        onOpen: select,
      }),
    [now, queryStorage, select],
  );

  const closePanel = () => {
    const id = selected;
    select(undefined);
    // Return focus to where the reviewer came from.
    if (id) requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-request-link="${CSS.escape(id)}"]`)?.focus());
  };

  return (
    <div className={styles.page} data-panel={selected ? '' : undefined}>
      <div className={styles.main}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>Access requests</h1>
          <QueueOverview
            counts={overview}
            filters={query.filters}
            onSelect={(filters) => setQuery(nextQuery(query, { type: 'filters', filters }))}
          />
        </div>
        <QueryTable
          caption="Access requests"
          hideCaption
          columns={columns}
          getRowId={(r) => r.requestId}
          filters={queueFilters}
          query={query}
          onQueryChange={setQuery}
          list={list}
          pageSizeOptions={PAGE_SIZES}
          labels={labels}
          activeRowId={selected}
          density="compact"
          onRowClick={(row) => select(row.requestId)}
        />
      </div>
      {selected && (
        <div className={styles.panelSlot}>
          <RequestPanel
            key={selected}
            requestId={selected}
            onClose={closePanel}
            onDecided={() => {
              list.refetch();
              setDecisions((n) => n + 1);
            }}
          />
        </div>
      )}
    </div>
  );
}
