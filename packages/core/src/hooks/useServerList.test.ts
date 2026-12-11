import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { TableQuery } from './tableQuery';
import { useServerList, type ListResult } from './useServerList';

const query = (page: number): TableQuery => ({
  filters: {},
  sort: { columnId: 'date', direction: 'desc' },
  page,
  pageSize: 10,
});

/** A fetcher whose responses the test resolves by hand, in any order. */
function controllableFetcher() {
  const calls: {
    query: TableQuery;
    signal: AbortSignal;
    resolve: (r: ListResult<string>) => void;
    reject: (e: unknown) => void;
  }[] = [];
  const fetcher = vi.fn(
    (q: TableQuery, signal: AbortSignal) =>
      new Promise<ListResult<string>>((resolve, reject) => calls.push({ query: q, signal, resolve, reject })),
  );
  return { fetcher, calls };
}

const page = (n: number): ListResult<string> => ({ rows: [`row-${n}`], total: 30 });

describe('useServerList', () => {
  it('starts loading with no data, then succeeds', async () => {
    const { fetcher, calls } = controllableFetcher();
    const { result } = renderHook(() => useServerList(query(1), fetcher));
    expect(result.current).toMatchObject({ status: 'loading', data: undefined });
    await act(async () => calls[0]!.resolve(page(1)));
    expect(result.current).toMatchObject({ status: 'success', data: page(1) });
  });

  it('keeps the previous rows while the next query loads', async () => {
    const { fetcher, calls } = controllableFetcher();
    const { result, rerender } = renderHook(({ q }) => useServerList(q, fetcher), { initialProps: { q: query(1) } });
    await act(async () => calls[0]!.resolve(page(1)));
    rerender({ q: query(2) });
    expect(result.current).toMatchObject({ status: 'loading', data: page(1) });
  });

  it('aborts the previous request when the query changes', async () => {
    const { fetcher, calls } = controllableFetcher();
    const { rerender } = renderHook(({ q }) => useServerList(q, fetcher), { initialProps: { q: query(1) } });
    rerender({ q: query(2) });
    expect(calls[0]!.signal.aborted).toBe(true);
    expect(calls[1]!.signal.aborted).toBe(false);
  });

  it('ignores a slow earlier response that arrives after a newer one', async () => {
    const { fetcher, calls } = controllableFetcher();
    const { result, rerender } = renderHook(({ q }) => useServerList(q, fetcher), { initialProps: { q: query(1) } });
    rerender({ q: query(2) });
    await act(async () => calls[1]!.resolve(page(2)));
    await act(async () => calls[0]!.resolve(page(1)));
    expect(result.current.data).toEqual(page(2));
  });

  it('reports errors and keeps the last good data', async () => {
    const { fetcher, calls } = controllableFetcher();
    const { result, rerender } = renderHook(({ q }) => useServerList(q, fetcher), { initialProps: { q: query(1) } });
    await act(async () => calls[0]!.resolve(page(1)));
    rerender({ q: query(2) });
    const failure = new Error('down');
    await act(async () => calls[1]!.reject(failure));
    expect(result.current).toMatchObject({ status: 'error', error: failure, data: page(1) });
  });

  it('refetch re-runs the same query', async () => {
    const { fetcher, calls } = controllableFetcher();
    const { result } = renderHook(() => useServerList(query(1), fetcher));
    await act(async () => calls[0]!.reject(new Error('down')));
    act(() => result.current.refetch());
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(calls[1]!.query).toEqual(query(1));
    expect(result.current.status).toBe('loading');
  });

  it('does not refetch for an equal query object or a new fetcher identity', async () => {
    const { fetcher } = controllableFetcher();
    type Fetcher = (q: TableQuery, s: AbortSignal) => Promise<ListResult<string>>;
    const initialProps: { q: TableQuery; f: Fetcher } = { q: query(1), f: fetcher };
    const { rerender } = renderHook(({ q, f }) => useServerList(q, f), {
      initialProps,
    });
    rerender({ q: query(1), f: (q, s) => fetcher(q, s) });
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
  });

  it('aborts the in-flight request on unmount', () => {
    const { fetcher, calls } = controllableFetcher();
    const { unmount } = renderHook(() => useServerList(query(1), fetcher));
    unmount();
    expect(calls[0]!.signal.aborted).toBe(true);
  });
});
