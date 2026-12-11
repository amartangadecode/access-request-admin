/**
 * Where a table's query lives, as a URL search string (without "?").
 * Injectable so the same hook works against the address bar, an in-memory
 * store (tests, Storybook) or a router's search-params API.
 */
export interface QueryStorage {
  get: () => string;
  set: (search: string) => void;
  subscribe: (listener: () => void) => () => void;
}

/**
 * The address bar. Each change is a history entry, so Back returns to the
 * previous filters/page. Create once (module level), not per render.
 */
export function urlStorage(): QueryStorage {
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());
  return {
    get: () => window.location.search.replace(/^\?/, ''),
    set: (search) => {
      const { pathname, hash } = window.location;
      window.history.pushState(window.history.state, '', `${pathname}${search ? `?${search}` : ''}${hash}`);
      // pushState fires no event; tell our own subscribers.
      notify();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      window.addEventListener('popstate', listener);
      return () => {
        listeners.delete(listener);
        window.removeEventListener('popstate', listener);
      };
    },
  };
}

/** In-memory storage, for tests and stories. */
export function memoryStorage(initial = ''): QueryStorage {
  let current = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set: (search) => {
      current = search;
      listeners.forEach((l) => l());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
