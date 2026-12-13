/**
 * Carrying the queue's view (filters, sort, page) to the full-page detail in
 * router state, so "Back to requests" returns to that list. A page opened
 * directly (new tab, bookmark, email link) has no state and returns to the
 * default queue.
 */
export interface QueueLocationState {
  queueSearch?: string;
}

/** URL of the queue view to return to: the one carried in router state, else the default. */
export function queueHref(state: unknown): string {
  const search = (state as QueueLocationState | null)?.queueSearch ?? '';
  return search ? `/requests?${search}` : '/requests';
}
