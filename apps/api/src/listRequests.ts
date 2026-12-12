import { DEFAULT_PAGE_SIZE, DEFAULT_SORT, MAX_PAGE_SIZE, priorityRank } from './constants';
import {
  REQUEST_STATUSES,
  REQUEST_TYPES,
  SORT_DIRECTIONS,
  SORT_KEYS,
  type AccessRequest,
  type RequestPage,
  ERROR_CODE,
  SORT_DIRECTION,
  SORT_KEY,
  type ListQuery,
  type SortKey,
} from './contract/types';
import { ApiFailure } from './errors';

type RawQuery = Record<string, unknown>;

/** A single string value, or undefined when absent or blank. Repeated params are rejected. */
function single(raw: RawQuery, name: string): string | undefined {
  const value = raw[name];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new ApiFailure(ERROR_CODE.BAD_REQUEST, `"${name}" must be given once.`);
  return value.trim() === '' ? undefined : value;
}

function oneOf<T extends string>(raw: RawQuery, name: string, allowed: readonly T[]): T | undefined {
  const value = single(raw, name);
  if (value === undefined) return undefined;
  if (!allowed.includes(value as T)) {
    throw new ApiFailure(ERROR_CODE.BAD_REQUEST, `"${name}" must be one of ${allowed.join(', ')}.`);
  }
  return value as T;
}

function positiveInt(raw: RawQuery, name: string): number | undefined {
  const value = single(raw, name);
  if (value === undefined) return undefined;
  if (!/^[1-9]\d*$/.test(value)) throw new ApiFailure(ERROR_CODE.BAD_REQUEST, `"${name}" must be a positive integer.`);
  return Number(value);
}

/**
 * Validates GET /requests params. Unknown enum values and malformed numbers
 * are 400s (a client bug should be loud); an oversized pageSize is capped,
 * as the contract specifies.
 */
export function parseListQuery(raw: RawQuery): ListQuery {
  return {
    status: oneOf(raw, 'status', REQUEST_STATUSES),
    type: oneOf(raw, 'type', REQUEST_TYPES),
    riskFlag: single(raw, 'riskFlag'),
    search: single(raw, 'search')?.trim(),
    sortBy: oneOf(raw, 'sortBy', SORT_KEYS) ?? DEFAULT_SORT.sortBy,
    sortDir: oneOf(raw, 'sortDir', SORT_DIRECTIONS) ?? DEFAULT_SORT.sortDir,
    page: positiveInt(raw, 'page') ?? 1,
    pageSize: Math.min(positiveInt(raw, 'pageSize') ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
  };
}

const text = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

/** Compares two records on one key, ascending. undefined = "no value". */
const compareBy: Record<SortKey, (a: AccessRequest, b: AccessRequest) => number> = {
  requestedAt: (a, b) => Date.parse(a.requestedAt) - Date.parse(b.requestedAt),
  // YYYY-MM-DD compares correctly as text. Missing handled by the caller.
  dueDate: (a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''),
  requester: (a, b) => text.compare(a.requester.name, b.requester.name),
  resource: (a, b) => text.compare(a.resource.name, b.resource.name),
  priority: (a, b) => priorityRank(a.priority) - priorityRank(b.priority),
};

/** Lower case without accents, so "tomas" finds "Tomás" (and "TOMÁS" finds "Tomas"). */
const searchable = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase();

function matches(record: AccessRequest, query: ListQuery): boolean {
  if (query.status && record.status !== query.status) return false;
  if (query.type && record.type !== query.type) return false;
  if (query.riskFlag && !(record.riskFlags ?? []).includes(query.riskFlag)) return false;
  if (query.search) {
    const needle = searchable(query.search);
    const haystack = [record.requester.name, record.resource.name, record.requestId];
    if (!haystack.some((field) => searchable(field).includes(needle))) return false;
  }
  return true;
}

export function listRequests(records: readonly AccessRequest[], query: ListQuery): RequestPage {
  const direction = query.sortDir === SORT_DIRECTION.asc ? 1 : -1;
  const compare = compareBy[query.sortBy];

  const sorted = records
    .filter((r) => matches(r, query))
    .sort((a, b) => {
      // Missing due dates go last in both directions: "no deadline" is never the most urgent.
      if (query.sortBy === SORT_KEY.dueDate && !a.dueDate !== !b.dueDate) return a.dueDate ? -1 : 1;
      // requestId tiebreak (always ascending) keeps pages stable across requests.
      return compare(a, b) * direction || a.requestId.localeCompare(b.requestId);
    });

  const start = (query.page - 1) * query.pageSize;
  return {
    items: sorted.slice(start, start + query.pageSize),
    page: query.page,
    pageSize: query.pageSize,
    total: sorted.length,
  };
}
