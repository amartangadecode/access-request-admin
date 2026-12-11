import type { QueryStorage } from '@ara/core/hooks';
import type { DataRouter } from 'react-router';

/**
 * QueryStorage on top of the router, so list state and the router agree on
 * one URL (and Back/Forward go through the router). Each change is a history
 * entry on the current path.
 */
export function routerStorage(router: DataRouter): QueryStorage {
  return {
    get: () => router.state.location.search.replace(/^\?/, ''),
    set: (search) => {
      void router.navigate({ pathname: router.state.location.pathname, search: search ? `?${search}` : '' });
    },
    subscribe: (listener) => router.subscribe(() => listener()),
  };
}
