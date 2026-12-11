import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { memoryStorage, urlStorage } from './queryStorage';
import type { TableQueryConfig } from './tableQuery';
import { useTableQuery } from './useTableQuery';

const config: TableQueryConfig = {
  defaults: { filters: {}, sort: { columnId: 'date', direction: 'desc' }, page: 1, pageSize: 25 },
  filterKeys: ['state'],
  filterValues: { state: ['OPEN', 'CLOSED'] },
  sortKeys: ['date', 'name'],
  pageSizeOptions: [10, 25],
};

describe('useTableQuery', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('reads the initial query from storage, falling back on garbage', () => {
    const storage = memoryStorage('state=OPEN&page=nope');
    const { result } = renderHook(() => useTableQuery({ ...config, storage }));
    expect(result.current[0]).toMatchObject({ filters: { state: 'OPEN' }, page: 1 });
  });

  it('writes changes to storage and re-renders with the new query', () => {
    const storage = memoryStorage();
    const { result } = renderHook(() => useTableQuery({ ...config, storage }));
    act(() => result.current[1]({ ...result.current[0], page: 3 }));
    expect(storage.get()).toBe('page=3');
    expect(result.current[0].page).toBe(3);
  });

  it('follows external storage changes (e.g. Back/Forward)', () => {
    const storage = memoryStorage('page=2');
    const { result } = renderHook(() => useTableQuery({ ...config, storage }));
    act(() => storage.set('page=5'));
    expect(result.current[0].page).toBe(5);
  });

  it('skips writing when the query did not change', () => {
    const storage = memoryStorage('page=2');
    let writes = 0;
    const counting = { ...storage, set: (s: string) => (writes++, storage.set(s)) };
    const { result } = renderHook(() => useTableQuery({ ...config, storage: counting }));
    act(() => result.current[1]({ ...result.current[0] }));
    expect(writes).toBe(0);
  });

  it('keeps the same query object across renders while the URL is unchanged', () => {
    const storage = memoryStorage('page=2');
    const { result, rerender } = renderHook(() => useTableQuery({ ...config, storage }));
    const first = result.current[0];
    rerender();
    expect(result.current[0]).toBe(first);
  });

  describe('with urlStorage', () => {
    it('pushes the query into the address bar as a new history entry', () => {
      const storage = urlStorage();
      const before = window.history.length;
      const { result } = renderHook(() => useTableQuery({ ...config, storage }));
      act(() => result.current[1]({ ...result.current[0], filters: { state: 'CLOSED' } }));
      expect(window.location.search).toBe('?state=CLOSED');
      expect(window.history.length).toBe(before + 1);
    });

    it('updates on popstate (Back/Forward)', () => {
      const storage = urlStorage();
      const { result } = renderHook(() => useTableQuery({ ...config, storage }));
      act(() => {
        window.history.replaceState(null, '', '/?page=4');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      expect(result.current[0].page).toBe(4);
    });
  });
});
