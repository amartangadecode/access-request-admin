import type { FilterValues } from '../components/Filter/Filter.types';
import type { SortState } from '../components/Table/Table.types';

/** Everything that determines which page of a server-side list is shown. */
export interface TableQuery {
  filters: FilterValues;
  sort: SortState;
  /** 1-based. */
  page: number;
  pageSize: number;
}

export type QueryChange =
  | { type: 'filters'; filters: FilterValues }
  | { type: 'sort'; sort: SortState }
  | { type: 'page'; page: number }
  | { type: 'pageSize'; pageSize: number };

/** Drops unset filters so equal queries serialize identically. */
const compact = (filters: FilterValues): FilterValues =>
  Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== ''));

/**
 * The single rule for moving between queries: anything that changes which
 * items match, or how many fit on a page, starts again at page 1. Only paging
 * keeps the rest of the query.
 */
export function nextQuery(prev: TableQuery, change: QueryChange): TableQuery {
  switch (change.type) {
    case 'filters':
      return { ...prev, filters: compact(change.filters), page: 1 };
    case 'sort':
      return { ...prev, sort: change.sort, page: 1 };
    case 'pageSize':
      return { ...prev, pageSize: change.pageSize, page: 1 };
    case 'page':
      return { ...prev, page: change.page };
  }
}

/** Stable string for a query: same query → same key, whatever the filter key order. */
export function queryKey(query: TableQuery): string {
  const filters = Object.keys(query.filters)
    .sort()
    .map((k) => [k, query.filters[k]]);
  return JSON.stringify([filters, query.sort.columnId, query.sort.direction, query.page, query.pageSize]);
}

export interface TableQueryConfig {
  /** Used for anything missing or invalid in the URL. `defaults.filters` may preset filters. */
  defaults: TableQuery;
  /** Filter ids; also their URL param names. */
  filterKeys: readonly string[];
  /** Allowed values per filter (e.g. select options). Filters not listed accept any non-empty text. */
  filterValues?: Readonly<Record<string, readonly string[]>>;
  sortKeys: readonly string[];
  pageSizeOptions: readonly number[];
  /** Prefixes every param, so two tables can share one URL. */
  prefix?: string;
}

const isPositiveInt = (raw: string | null): raw is string => raw !== null && /^[1-9]\d*$/.test(raw);

/**
 * Reads a query from URL params. Never throws: anything garbled, unknown or
 * out of range falls back to the default, so a hand-edited or stale link
 * still opens a valid view.
 */
export function parseQuery(search: string, config: TableQueryConfig): TableQuery {
  const params = new URLSearchParams(search);
  const p = (name: string) => `${config.prefix ?? ''}${name}`;
  const { defaults } = config;

  const filters: FilterValues = {};
  for (const key of config.filterKeys) {
    const raw = params.get(p(key));
    if (raw === null) {
      if (defaults.filters[key] !== undefined) filters[key] = defaults.filters[key];
      continue;
    }
    // Present but empty = explicitly "all", even when the default presets a value.
    if (raw === '') continue;
    const allowed = config.filterValues?.[key];
    const value = !allowed || allowed.includes(raw) ? raw : defaults.filters[key];
    if (value !== undefined) filters[key] = value;
  }

  const sortBy = params.get(p('sortBy'));
  const sortDir = params.get(p('sortDir'));
  const pageSizeRaw = params.get(p('pageSize'));
  const pageSize = isPositiveInt(pageSizeRaw) && config.pageSizeOptions.includes(Number(pageSizeRaw))
    ? Number(pageSizeRaw)
    : defaults.pageSize;
  const pageRaw = params.get(p('page'));

  return {
    filters,
    sort: {
      columnId: sortBy !== null && config.sortKeys.includes(sortBy) ? sortBy : defaults.sort.columnId,
      direction: sortDir === 'asc' || sortDir === 'desc' ? sortDir : defaults.sort.direction,
    },
    page: isPositiveInt(pageRaw) ? Number(pageRaw) : defaults.page,
    pageSize,
  };
}

/**
 * Writes a query into URL params, leaving params that aren't ours untouched.
 * Values equal to their default are omitted, so the default view has a clean URL.
 */
export function serializeQuery(query: TableQuery, config: TableQueryConfig, currentSearch = ''): string {
  const params = new URLSearchParams(currentSearch);
  const p = (name: string) => `${config.prefix ?? ''}${name}`;
  const { defaults } = config;

  const set = (name: string, value: string | undefined) => {
    if (value === undefined) params.delete(p(name));
    else params.set(p(name), value);
  };

  for (const key of config.filterKeys) {
    const value = query.filters[key];
    const fallback = defaults.filters[key];
    // Unset while a default exists must be written as "" or reloading would bring the default back.
    set(key, value === fallback ? undefined : (value ?? ''));
  }
  set('sortBy', query.sort.columnId === defaults.sort.columnId ? undefined : query.sort.columnId);
  set('sortDir', query.sort.direction === defaults.sort.direction ? undefined : query.sort.direction);
  set('page', query.page === 1 ? undefined : String(query.page));
  set('pageSize', query.pageSize === defaults.pageSize ? undefined : String(query.pageSize));

  return params.toString();
}
