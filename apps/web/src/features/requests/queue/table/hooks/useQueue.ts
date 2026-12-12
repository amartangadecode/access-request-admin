import { QUERY_CHANGE, readQueryState, toQueryParams, type QueryTableChange } from '@ping/core/composite/QueryTable';
import { useCallback, useEffect, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { setParams } from '@ping/core/url';
import { useSelection } from '../../bulk/hooks/useSelection';
import { queueSearchOf, rememberQueueSearch } from '../../../shared/queueLocation';
import { useRequestsList } from '../api';
import { applyChange, queryKey } from '../utils';
import { QUEUE_QUERY_CONFIG } from '../config/queueConfig';
import type { QueueFilters } from '../queue.types';

/**
 * Everything the queue screen needs, in four parts:
 * - header:    the current filters (which chip is active) and choosing a chip
 * - filter:    the current query and applying a change to it
 * - data:      the current page of requests
 * - selection: rows selected for a bulk decision
 *
 * The URL is the single source of truth: a change writes the URL, the query
 * is read back from it, and the request follows from the query. Refresh,
 * shared links and Back/Forward take the same path as a click.
 */
export function useQueue() {
  const [params, setSearchParams] = useSearchParams();
  const search = params.toString();
  const query = useMemo(() => readQueryState(new URLSearchParams(search), QUEUE_QUERY_CONFIG), [search]);

  const change = useCallback(
    (c: QueryTableChange) => {
      const next = setParams(params, toQueryParams(applyChange(query, c), QUEUE_QUERY_CONFIG));
      // A no-op change would only add a duplicate history entry.
      if (next.toString() !== params.toString()) setSearchParams(next);
    },
    [params, query, setSearchParams],
  );

  const data = useRequestsList(query);
  const selection = useSelection(data.data, queryKey(query));

  // Remember this view so a full-page detail opened without router state can return to it.
  const { search: location } = useLocation();
  useEffect(() => rememberQueueSearch(queueSearchOf(location)), [location]);

  return {
    header: {
      filters: query.filters,
      onSelect: (filters: QueueFilters) => change({ type: QUERY_CHANGE.FILTERS, filters }),
    },
    filter: { query, change },
    data,
    selection,
  };
}

export type Queue = ReturnType<typeof useQueue>;
