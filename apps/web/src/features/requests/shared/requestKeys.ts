/**
 * Query keys for everything about access requests. One prefix, so a decision
 * can invalidate the queue page and the open record at once.
 */
export const requestKeys = {
  all: ['requests'] as const,
  /** One list view, identified by a stable string for its query (see the queue's queryKey). */
  list: (viewKey: string) => [...requestKeys.all, 'list', viewKey] as const,
  detail: (requestId: string) => [...requestKeys.all, 'detail', requestId] as const,
};
