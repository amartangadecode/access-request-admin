import type { AccessRequestsClient } from '@ara/api-client/access-requests';
import type { AccessRequest } from '@ara/contracts/access-requests';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface RequestState {
  data: AccessRequest | undefined;
  status: 'loading' | 'success' | 'error';
  error: unknown;
}

/**
 * One request by id, always fetched fresh (never trusted from the list page),
 * because a decision must be sent with the current version.
 * `refetch` resolves with the latest record, for conflict recovery.
 */
export function useRequest(client: AccessRequestsClient, requestId: string) {
  const [state, setState] = useState<RequestState>({ data: undefined, status: 'loading', error: undefined });
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(async (): Promise<AccessRequest | undefined> => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState((s) => ({ ...s, status: 'loading', error: undefined }));
    try {
      const data = await client.getRequest(requestId, { signal: current.signal });
      if (!current.signal.aborted) setState({ data, status: 'success', error: undefined });
      return data;
    } catch (error) {
      if (!current.signal.aborted) setState((s) => ({ data: s.data, status: 'error', error }));
      return undefined;
    }
  }, [client, requestId]);

  useEffect(() => {
    void load();
    return () => controller.current?.abort();
  }, [load]);

  /** Replace with a record the server just returned (e.g. a 200 from deciding). */
  const setData = useCallback((data: AccessRequest) => setState({ data, status: 'success', error: undefined }), []);

  return { ...state, refetch: load, setData };
}
