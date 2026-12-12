import { getParam, oneOf, positiveInt } from '../../../utils/url';
import type { SortDirection } from '../../primitives/Table/Table.types';
import { FILTER_KIND, type FilterField, type FilterValues } from '../Filter/Filter.types';
import type { QueryTableState } from './QueryTable.types';

/*
 * A QueryTable's state in the URL, derived from its filter fields: field ids
 * are the keys, select options are the allowed values. Pure functions; the
 * app reads and writes the URL through its router.
 */

export interface QueryStateConfig<Filters extends FilterValues, SortKey extends string> {
  fields: FilterField[];
  defaults: QueryTableState<Filters, SortKey>;
  sortKeys: readonly SortKey[];
  pageSizes: readonly number[];
}

const SORT_DIRECTIONS: readonly SortDirection[] = ['asc', 'desc'];

/** One field's value if valid: search is trimmed (blank = none); a select value must be one of its options. */
function validValue(field: FilterField, value: string | undefined): string | undefined {
  if (field.kind === FILTER_KIND.SEARCH) return value?.trim() || undefined;
  return value ? field.options.find((o) => o.value === value)?.value : undefined;
}

/** Keeps only the fields' valid values; unknown keys and invalid values are dropped. */
export function sanitizeFilterValues<Filters extends FilterValues>(values: FilterValues, fields: FilterField[]): Filters {
  const entries = fields.map((f) => [f.id, validValue(f, values[f.id])] as const).filter(([, v]) => v !== undefined);
  return Object.fromEntries(entries) as Filters;
}

/**
 * URL → state. Never throws: unknown, garbled or out-of-range values fall
 * back to the defaults, so a hand-edited or stale link still opens a valid view.
 * A filter key present but empty (`status=`) means "not filtered", overriding its default.
 */
export function readQueryState<Filters extends FilterValues, SortKey extends string>(
  params: URLSearchParams,
  { fields, defaults, sortKeys, pageSizes }: QueryStateConfig<Filters, SortKey>,
): QueryTableState<Filters, SortKey> {
  const filters: FilterValues = {};
  for (const field of fields) {
    const raw = getParam(params, field.id);
    const fallback = defaults.filters[field.id];
    filters[field.id] = raw === undefined ? fallback : raw === '' ? undefined : (validValue(field, raw) ?? fallback);
  }
  const pageSize = positiveInt(getParam(params, 'pageSize'));
  return {
    filters: sanitizeFilterValues<Filters>(filters, fields),
    sort: {
      columnId: oneOf(getParam(params, 'sortBy'), sortKeys) ?? defaults.sort.columnId,
      direction: oneOf(getParam(params, 'sortDir'), SORT_DIRECTIONS) ?? defaults.sort.direction,
    },
    page: positiveInt(getParam(params, 'page')) ?? 1,
    pageSize: pageSize !== undefined && pageSizes.includes(pageSize) ? pageSize : defaults.pageSize,
  };
}

/**
 * State → URL params to apply. Values equal to the default are removed, so
 * the default view has a clean URL. Clearing a filter that has a default
 * writes it empty (`status=`) so a reload doesn't bring the default back.
 */
export function toQueryParams<Filters extends FilterValues, SortKey extends string>(
  state: QueryTableState<Filters, SortKey>,
  { fields, defaults }: Pick<QueryStateConfig<Filters, SortKey>, 'fields' | 'defaults'>,
): Record<string, string | undefined> {
  const params: Record<string, string | undefined> = {};
  for (const { id } of fields) {
    const value = state.filters[id];
    const fallback = defaults.filters[id];
    params[id] = value === fallback ? undefined : (value ?? (fallback === undefined ? undefined : ''));
  }
  return {
    ...params,
    sortBy: state.sort.columnId === defaults.sort.columnId ? undefined : state.sort.columnId,
    sortDir: state.sort.direction === defaults.sort.direction ? undefined : state.sort.direction,
    page: state.page === 1 ? undefined : String(state.page),
    pageSize: state.pageSize === defaults.pageSize ? undefined : String(state.pageSize),
  };
}
