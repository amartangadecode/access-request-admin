import { setParams } from '@ping/core/url';

/**
 * Carrying the queue's view (filters, sort, page) to the full-page detail, so
 * its "Requests" breadcrumb returns to exactly that view.
 *
 * In-app navigation passes it in router state. A page opened in a new tab or
 * from a bookmark has no state, so the last queue view seen in this tab is
 * remembered in sessionStorage as a fallback.
 */
export interface QueueLocationState {
  queueSearch?: string;
}

const KEY = 'ping:queue-search';

/** The queue's query string without the drawer selection. */
export const queueSearchOf = (search: string): string => setParams(new URLSearchParams(search), { selected: undefined }).toString();

export function rememberQueueSearch(search: string): void {
  try {
    sessionStorage.setItem(KEY, search);
  } catch {
    // Storage can be unavailable (private mode, blocked); the fallback is the default view.
  }
}

export function recallQueueSearch(): string | undefined {
  try {
    return sessionStorage.getItem(KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

/** URL of the queue view to return to: router state, else this tab's last view, else the default. */
export function queueHref(state: unknown): string {
  const search = (state as QueueLocationState | null)?.queueSearch ?? recallQueueSearch() ?? '';
  return search ? `/requests?${search}` : '/requests';
}

/** True when the page was opened from the queue in this app (not a direct visit). */
export const cameFromQueue = (state: unknown): boolean => typeof (state as QueueLocationState | null)?.queueSearch === 'string';
