import { SORT_DIRECTION, SORT_KEY, type Priority, type SortDirection, type SortKey } from './contract/types';

// Server behavior the contract documents (a test checks the spec agrees).
export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;
export const MAX_BULK_ITEMS = 100;

export const DEFAULT_SORT: { sortBy: SortKey; sortDir: SortDirection } = {
  sortBy: SORT_KEY.requestedAt,
  sortDir: SORT_DIRECTION.desc,
};

const PRIORITY_RANK: Record<Priority, number> = { LOW: 0, NORMAL: 1, HIGH: 2 };

/** Sort rank: LOW < NORMAL < HIGH. Unknown values rank lowest. */
export const priorityRank = (priority: string): number => PRIORITY_RANK[priority as Priority] ?? -1;
