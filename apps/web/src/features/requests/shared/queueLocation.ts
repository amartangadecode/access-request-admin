import { setParams } from '@ping/core/url';

/**
 * Carrying the queue's view (filters, sort, page) to the full-page detail in
 * router state, so "Back to requests" returns to exactly that view. A page
 * opened directly (new tab, bookmark, email link) has no state and returns to
 * the default queue.
 */
export interface QueueLocationState {
  queueSearch?: string;
}

/** The queue's query string without the drawer selection. */
export const queueSearchOf = (search: string): string => setParams(new URLSearchParams(search), { selected: undefined }).toString();

/** URL of the queue view to return to: the one carried in router state, else the default. */
export function queueHref(state: unknown): string {
  const search = (state as QueueLocationState | null)?.queueSearch ?? '';
  return search ? `/requests?${search}` : '/requests';
}

/** True when the page was opened from the queue in this app (not a direct visit). */
export const cameFromQueue = (state: unknown): boolean => typeof (state as QueueLocationState | null)?.queueSearch === 'string';
