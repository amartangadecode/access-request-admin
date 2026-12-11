import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react';
import type { QueryStorage } from './queryStorage';
import { parseQuery, serializeQuery, type TableQuery, type TableQueryConfig } from './tableQuery';

export interface UseTableQueryOptions extends TableQueryConfig {
  /** Create once and pass the same instance every render. */
  storage: QueryStorage;
}

/**
 * The table query, stored in (and read back from) `storage`, usually the URL.
 * Refresh, Back/Forward and shared links all restore the same view, and any
 * garbage in the URL falls back to defaults.
 *
 * The config is read on every change but treated as static.
 */
export function useTableQuery(options: UseTableQueryOptions): [TableQuery, (next: TableQuery) => void] {
  const { storage } = options;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const search = useSyncExternalStore(storage.subscribe, storage.get, storage.get);
  const query = useMemo(() => parseQuery(search, optionsRef.current), [search]);

  const setQuery = useCallback(
    (next: TableQuery) => {
      const current = storage.get();
      const serialized = serializeQuery(next, optionsRef.current, current);
      // No-op changes would only add duplicate history entries.
      if (serialized !== current) storage.set(serialized);
    },
    [storage],
  );

  return [query, setQuery];
}
