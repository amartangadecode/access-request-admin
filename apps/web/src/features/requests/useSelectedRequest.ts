import type { QueryStorage } from '@ara/core/hooks';
import { useCallback, useSyncExternalStore } from 'react';

const PARAM = 'selected';

/** Search string with `selected` set (or removed), all other params kept. */
export function withSelected(search: string, requestId: string | undefined): string {
  const params = new URLSearchParams(search);
  if (requestId) params.set(PARAM, requestId);
  else params.delete(PARAM);
  return params.toString();
}

/**
 * The request open in the detail panel, kept in the URL (?selected=id) so a
 * refresh or a shared link reopens it. Uses the same storage as the queue.
 */
export function useSelectedRequest(storage: QueryStorage): [string | undefined, (id: string | undefined) => void] {
  const search = useSyncExternalStore(storage.subscribe, storage.get, storage.get);
  const selected = new URLSearchParams(search).get(PARAM) || undefined;
  const select = useCallback((id: string | undefined) => storage.set(withSelected(storage.get(), id)), [storage]);
  return [selected, select];
}
