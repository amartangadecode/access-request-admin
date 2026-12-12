import { describe, expect, it } from 'vitest';
import { FILTER_KIND, type FilterField } from '../Filter/Filter.types';
import { readQueryState, sanitizeFilterValues, toQueryParams, type QueryStateConfig } from './queryState';

// A screen unrelated to access requests: the functions only know the config.
const fields: FilterField[] = [
  { kind: FILTER_KIND.SEARCH, id: 'q', label: 'Search' },
  {
    kind: FILTER_KIND.SELECT,
    id: 'colour',
    label: 'Colour',
    options: [
      { value: '', label: 'Any' },
      { value: 'red', label: 'Red' },
      { value: 'blue', label: 'Blue' },
    ],
  },
  {
    kind: FILTER_KIND.SELECT,
    id: 'size',
    label: 'Size',
    options: [
      { value: '', label: 'Any' },
      { value: 'S', label: 'S' },
      { value: 'L', label: 'L' },
    ],
  },
];
const config: QueryStateConfig<{ q?: string; colour?: string; size?: string }, 'name' | 'price'> = {
  fields,
  defaults: { filters: { colour: 'red' }, sort: { columnId: 'name', direction: 'asc' }, page: 1, pageSize: 20 },
  sortKeys: ['name', 'price'],
  pageSizes: [20, 50],
};
const read = (search: string) => readQueryState(new URLSearchParams(search), config);

describe('readQueryState', () => {
  it('an empty URL is the default state', () => {
    expect(read('')).toEqual(config.defaults);
  });

  it('reads filter keys from the field ids, and sort and paging', () => {
    expect(read('q=lamp&colour=blue&size=L&sortBy=price&sortDir=desc&page=3&pageSize=50')).toEqual({
      filters: { q: 'lamp', colour: 'blue', size: 'L' },
      sort: { columnId: 'price', direction: 'desc' },
      page: 3,
      pageSize: 50,
    });
  });

  it('invalid values fall back to the defaults', () => {
    expect(read('colour=green&size=XL&sortBy=secret&sortDir=up&page=0&pageSize=30')).toEqual(config.defaults);
  });

  it('a present-but-empty key means "not filtered", overriding the default', () => {
    expect(read('colour=').filters).toEqual({});
  });

  it('trims search, ignores a blank one, and ignores keys that are not fields', () => {
    expect(read('q=%20lamp%20&other=x').filters).toEqual({ q: 'lamp', colour: 'red' });
    expect(read('q=%20%20').filters).toEqual({ colour: 'red' });
  });
});

describe('toQueryParams', () => {
  it('the default state writes nothing, so the default URL is clean', () => {
    expect(Object.values(toQueryParams(config.defaults, config)).every((v) => v === undefined)).toBe(true);
  });

  it('writes only what differs, and an empty key when a defaulted filter is cleared', () => {
    const params = toQueryParams({ ...config.defaults, filters: { size: 'S' }, page: 2 }, config);
    expect(params).toMatchObject({ colour: '', size: 'S', q: undefined, page: '2', sortBy: undefined });
  });

  it('round-trips through the URL', () => {
    const state = {
      filters: { q: 'lamp', size: 'L' },
      sort: { columnId: 'price' as const, direction: 'desc' as const },
      page: 2,
      pageSize: 50,
    };
    const params = new URLSearchParams(
      Object.entries(toQueryParams(state, config)).filter((e): e is [string, string] => e[1] !== undefined),
    );
    expect(read(params.toString())).toEqual(state);
  });
});

describe('sanitizeFilterValues', () => {
  it('keeps only valid values of known fields', () => {
    expect(sanitizeFilterValues({ q: ' x ', colour: 'green', size: 'S', extra: '1' }, fields)).toEqual({ q: 'x', size: 'S' });
  });
});
