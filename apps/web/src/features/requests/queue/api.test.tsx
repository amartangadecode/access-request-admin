import type { QueueQuery } from './QueuePage.types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { waitFor, act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ServicesProvider } from '../../../app/services';
import { deferred, makeRequest, apiError, fakeClient } from '../../../../test/fixtures';
import { requestKeys } from '../shared/requestKeys';
import { useBulkDecide, useRequestsList } from './api';

const query = (page: number): QueueQuery => ({
  filters: { status: 'PENDING' },
  sort: { columnId: 'dueDate', direction: 'asc' },
  page,
  pageSize: 10,
});

function setup(listRequests: (...args: never[]) => unknown) {
  const client = fakeClient({ listRequests });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const services = { accessRequests: client };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <ServicesProvider services={services}>{children}</ServicesProvider>
    </QueryClientProvider>
  );
  return renderHook(({ q }) => useRequestsList(q), { wrapper, initialProps: { q: query(1) } });
}

describe('useRequestsList', () => {
  it('first load: loading with no data, then the rows and total', async () => {
    const page1 = makeRequest({ requestId: 'ar-1' });
    const { result } = setup(vi.fn(async () => ({ items: [page1], page: 1, pageSize: 10, total: 11 })));
    expect(result.current).toMatchObject({ status: 'loading', data: undefined });
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.data).toEqual({ rows: [page1], total: 11 });
  });

  it('passes the table query to the API and a cancellation signal', async () => {
    const listRequests = vi.fn(async () => ({ items: [], page: 1, pageSize: 10, total: 0 }));
    setup(listRequests);
    await waitFor(() => expect(listRequests).toHaveBeenCalled());
    expect(listRequests).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'PENDING', sortBy: 'dueDate', sortDir: 'asc', page: 1, pageSize: 10 }),
      { signal: expect.any(AbortSignal) },
    );
  });

  it('keeps the previous page on screen while the next one loads', async () => {
    const next = deferred<{ items: never[]; page: number; pageSize: number; total: number }>();
    const listRequests = vi
      .fn()
      .mockResolvedValueOnce({ items: [makeRequest({ requestId: 'ar-1' })], page: 1, pageSize: 10, total: 11 })
      .mockReturnValueOnce(next.promise);
    const { result, rerender } = setup(listRequests);
    await waitFor(() => expect(result.current.status).toBe('success'));
    rerender({ q: query(2) });
    await waitFor(() => expect(result.current.status).toBe('loading'));
    expect(result.current.data?.rows[0]?.requestId).toBe('ar-1');
    await act(async () => next.resolve({ items: [], page: 2, pageSize: 10, total: 11 }));
    await waitFor(() => expect(result.current.status).toBe('success'));
  });

  it('reports errors, and refetch retries the same query', async () => {
    const listRequests = vi
      .fn()
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce({ items: [], page: 1, pageSize: 10, total: 0 });
    const { result } = setup(listRequests);
    await waitFor(() => expect(result.current.status).toBe('error'));
    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(listRequests).toHaveBeenCalledTimes(2);
  });
});

function setupMutation<T>(hook: () => T, client: ReturnType<typeof fakeClient>) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const services = { accessRequests: client };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <ServicesProvider services={services}>{children}</ServicesProvider>
    </QueryClientProvider>
  );
  return { ...renderHook(hook, { wrapper }), queryClient, invalidate };
}

describe('useBulkDecide', () => {
  it('returns per-item results and refreshes request data', async () => {
    const response = { results: [{ requestId: 'a', outcome: 'SUCCESS' as const }] };
    const client = fakeClient({ bulkDecide: vi.fn(async () => response) });
    const { result, invalidate } = setupMutation(() => useBulkDecide(), client);
    const body = { decision: 'APPROVE' as const, items: [{ requestId: 'a', version: 1 }] };
    await expect(act(() => result.current.mutateAsync(body))).resolves.toEqual(response);
    expect(client.bulkDecide).toHaveBeenCalledWith(body);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: requestKeys.all });
  });

  it('refreshes even when the whole call fails, since some items may have been applied', async () => {
    const client = fakeClient({ bulkDecide: vi.fn(async () => Promise.reject(apiError('NETWORK'))) });
    const { result, invalidate } = setupMutation(() => useBulkDecide(), client);
    await expect(
      act(() => result.current.mutateAsync({ decision: 'DENY', justification: 'x', items: [{ requestId: 'a', version: 1 }] })),
    ).rejects.toMatchObject({ code: 'NETWORK' });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: requestKeys.all });
  });
});
