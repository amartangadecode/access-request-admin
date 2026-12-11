import type { Priority, RiskFlag, SortDirection, SortKey } from './types';

export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;
export const MAX_BULK_ITEMS = 100;

export const DEFAULT_SORT: { sortBy: SortKey; sortDir: SortDirection } = {
  sortBy: 'requestedAt',
  sortDir: 'desc',
};

const PRIORITY_RANK: Record<Priority, number> = { LOW: 0, NORMAL: 1, HIGH: 2 };

/** Sort rank: LOW < NORMAL < HIGH. Unknown values rank lowest. */
export const priorityRank = (priority: string): number => PRIORITY_RANK[priority as Priority] ?? -1;

/**
 * Flags the product has copy for. The data may carry others; those are still
 * filterable through the API and must still be shown.
 */
export const KNOWN_RISK_FLAGS: readonly RiskFlag[] = ['SOD_CONFLICT', 'PRIVILEGED_ACCESS', 'DORMANT_90D', 'NEW_REQUESTER'];
