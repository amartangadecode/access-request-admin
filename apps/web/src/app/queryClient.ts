import { QueryClient } from '@tanstack/react-query';

/**
 * Server state lives in TanStack Query's cache. Defaults suit a triage queue:
 * data is considered stale immediately (decisions by others matter), the
 * queue refreshes when the window regains focus, and failed reads retry once.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 0, refetchOnWindowFocus: true, retry: 1 },
    },
  });
}
