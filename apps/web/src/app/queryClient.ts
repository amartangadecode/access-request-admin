import { QueryClient } from '@tanstack/react-query';

/**
 * Refresh on window focus, but not while a dialog or the drawer is open
 * (all are native <dialog> elements): nothing changes under a reviewer who
 * is in the middle of a decision. The next focus or decision refreshes it.
 */
export const noModalOpen = (): boolean => !document.querySelector('dialog[open]');

/**
 * Server state lives in TanStack Query's cache. Defaults suit a triage queue:
 * data is considered stale immediately (decisions by others matter), the
 * queue refreshes when the window regains focus (unless a modal is open),
 * and failed reads retry once.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 0, refetchOnWindowFocus: noModalOpen, retry: 1 },
    },
  });
}
