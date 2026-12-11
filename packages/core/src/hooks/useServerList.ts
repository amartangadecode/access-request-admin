import { useCallback, useEffect, useRef, useState } from 'react';
import { queryKey, type TableQuery } from './tableQuery';

export interface ListResult<T> {
  rows: T[];
  total: number;
}

/** Fetches one page. Must honor `signal` so superseded requests are cancelled. */
export type ListFetcher<T> = (query: TableQuery, signal: AbortSignal) => Promise<ListResult<T>>;

export type ListStatus = 'loading' | 'success' | 'error';

export interface ServerList<T> {
  /** Last successful result; kept while the next page loads so rows never vanish. */
  data: ListResult<T> | undefined;
  status: ListStatus;
  error: unknown;
  /** Re-runs the current query, e.g. from a Retry button. */
  refetch: () => void;
}

interface State<T> {
  data: ListResult<T> | undefined;
  status: ListStatus;
  error: unknown;
}

/**
 * Fetches whenever the query changes. Each new query aborts the previous
 * request, and a response only lands if its request is still current, so a
 * slow early response can never overwrite a newer one.
 *
 * The fetcher may change identity freely; only the query (by value) and
 * refetch() trigger a request.
 */
export function useServerList<T>(query: TableQuery, fetcher: ListFetcher<T>): ServerList<T> {
  const [state, setState] = useState<State<T>>({ data: undefined, status: 'loading', error: undefined });
  const [attempt, setAttempt] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const queryRef = useRef(query);
  queryRef.current = query;
  const key = queryKey(query);

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ data: s.data, status: 'loading', error: undefined }));
    fetcherRef.current(queryRef.current, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ data, status: 'success', error: undefined });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setState((s) => ({ data: s.data, status: 'error', error }));
      },
    );
    return () => controller.abort();
  }, [key, attempt]);

  const refetch = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, refetch };
}
