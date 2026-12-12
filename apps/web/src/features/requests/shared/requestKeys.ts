import { queryKey } from '../queue/table/utils';
import type { QueueQuery } from '../queue/table/queue.types';

/**
 * Query keys for everything about access requests. One prefix, so a decision
 * can invalidate the queue page, the overview counts and the open record at once.
 */
export const requestKeys = {
  all: ['requests'] as const,
  list: (query: QueueQuery) => [...requestKeys.all, 'list', queryKey(query)] as const,
  detail: (requestId: string) => [...requestKeys.all, 'detail', requestId] as const,
  overview: () => [...requestKeys.all, 'overview'] as const,
};
