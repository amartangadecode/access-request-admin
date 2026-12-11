import { describe, expect, it } from 'vitest';
import { nextQuery, parseQuery, queryKey, serializeQuery, type TableQuery, type TableQueryConfig } from './tableQuery';

const base: TableQuery = {
  filters: { state: 'OPEN', search: 'pay' },
  sort: { columnId: 'name', direction: 'asc' },
  page: 3,
  pageSize: 25,
};

describe('nextQuery', () => {
  it.each([
    ['filters', { type: 'filters', filters: { state: 'CLOSED' } }],
    ['sort', { type: 'sort', sort: { columnId: 'date', direction: 'desc' } }],
    ['pageSize', { type: 'pageSize', pageSize: 50 }],
  ] as const)('a %s change goes back to page 1', (_name, change) => {
    expect(nextQuery(base, change).page).toBe(1);
  });

  it('a page change keeps filters, sort and page size', () => {
    expect(nextQuery(base, { type: 'page', page: 4 })).toEqual({ ...base, page: 4 });
  });

  it('applies exactly the changed part', () => {
    expect(nextQuery(base, { type: 'sort', sort: { columnId: 'date', direction: 'desc' } })).toEqual({
      ...base,
      sort: { columnId: 'date', direction: 'desc' },
      page: 1,
    });
    expect(nextQuery(base, { type: 'pageSize', pageSize: 50 }).pageSize).toBe(50);
  });

  it('drops unset and empty filters', () => {
    const next = nextQuery(base, { type: 'filters', filters: { state: undefined, search: '', kind: 'APP' } });
    expect(next.filters).toEqual({ kind: 'APP' });
  });

  it('does not mutate the previous query', () => {
    const copy = structuredClone(base);
    nextQuery(base, { type: 'filters', filters: {} });
    expect(base).toEqual(copy);
  });
});

describe('queryKey', () => {
  it('is the same for equal queries regardless of filter key order', () => {
    const a = { ...base, filters: { state: 'OPEN', search: 'pay' } };
    const b = { ...base, filters: { search: 'pay', state: 'OPEN' } };
    expect(queryKey(a)).toBe(queryKey(b));
  });

  it('differs when any part differs', () => {
    expect(queryKey(base)).not.toBe(queryKey({ ...base, page: 4 }));
    expect(queryKey(base)).not.toBe(queryKey({ ...base, sort: { columnId: 'name', direction: 'desc' } }));
  });
});

const config: TableQueryConfig = {
  defaults: { filters: {}, sort: { columnId: 'date', direction: 'desc' }, page: 1, pageSize: 25 },
  filterKeys: ['search', 'state'],
  filterValues: { state: ['OPEN', 'CLOSED'] },
  sortKeys: ['date', 'name'],
  pageSizeOptions: [10, 25, 50],
};

describe('parseQuery', () => {
  it('returns the defaults for an empty URL', () => {
    expect(parseQuery('', config)).toEqual(config.defaults);
  });

  it('reads every part of a valid URL', () => {
    expect(parseQuery('search=pay&state=OPEN&sortBy=name&sortDir=asc&page=3&pageSize=50', config)).toEqual({
      filters: { search: 'pay', state: 'OPEN' },
      sort: { columnId: 'name', direction: 'asc' },
      page: 3,
      pageSize: 50,
    });
  });

  it.each([
    ['page=0', { page: 1 }],
    ['page=-2', { page: 1 }],
    ['page=abc', { page: 1 }],
    ['page=2.5', { page: 1 }],
    ['pageSize=1000', { pageSize: 25 }],
    ['pageSize=30', { pageSize: 25 }],
    ['sortBy=hacked', { sort: { columnId: 'date', direction: 'desc' } }],
    ['sortDir=sideways', { sort: { columnId: 'date', direction: 'desc' } }],
    ['sortBy=name', { sort: { columnId: 'name', direction: 'desc' } }],
  ])('falls back to defaults for garbage: %s', (search, expected) => {
    expect(parseQuery(search, config)).toMatchObject(expected);
  });

  it('drops a filter value outside its allowed values', () => {
    expect(parseQuery('state=DELETED', config).filters).toEqual({});
  });

  it('accepts any text for filters without an allowed list', () => {
    expect(parseQuery('search=%3Cscript%3E', config).filters).toEqual({ search: '<script>' });
  });

  it('ignores params that are not filter keys', () => {
    expect(parseQuery('evil=1&state=OPEN', config).filters).toEqual({ state: 'OPEN' });
  });

  it('applies default filters when absent, and "" as an explicit "all"', () => {
    const withDefault = { ...config, defaults: { ...config.defaults, filters: { state: 'OPEN' } } };
    expect(parseQuery('', withDefault).filters).toEqual({ state: 'OPEN' });
    expect(parseQuery('state=', withDefault).filters).toEqual({});
  });

  it('reads only its own prefixed params', () => {
    const prefixed = { ...config, prefix: 't1_' };
    expect(parseQuery('page=9&t1_page=2&t1_state=CLOSED', prefixed)).toMatchObject({
      page: 2,
      filters: { state: 'CLOSED' },
    });
  });
});

describe('serializeQuery', () => {
  it('writes nothing for the default query', () => {
    expect(serializeQuery(config.defaults, config)).toBe('');
  });

  it('writes only what differs from the defaults', () => {
    const q: TableQuery = { ...config.defaults, filters: { state: 'OPEN' }, page: 2 };
    expect(serializeQuery(q, config)).toBe('state=OPEN&page=2');
  });

  it('round-trips through parseQuery', () => {
    const q: TableQuery = {
      filters: { search: 'pay roll', state: 'CLOSED' },
      sort: { columnId: 'name', direction: 'asc' },
      page: 4,
      pageSize: 10,
    };
    expect(parseQuery(serializeQuery(q, config), config)).toEqual(q);
  });

  it('writes "" for a cleared filter that has a default, so reload keeps it cleared', () => {
    const withDefault = { ...config, defaults: { ...config.defaults, filters: { state: 'OPEN' } } };
    const cleared: TableQuery = { ...withDefault.defaults, filters: {} };
    const search = serializeQuery(cleared, withDefault);
    expect(search).toBe('state=');
    expect(parseQuery(search, withDefault).filters).toEqual({});
  });

  it('keeps params that belong to someone else', () => {
    expect(serializeQuery({ ...config.defaults, page: 2 }, config, 'selected=ar-1&page=7')).toBe('selected=ar-1&page=2');
  });

  it('removes params that went back to their default', () => {
    expect(serializeQuery(config.defaults, config, 'state=OPEN&page=3')).toBe('');
  });
});
