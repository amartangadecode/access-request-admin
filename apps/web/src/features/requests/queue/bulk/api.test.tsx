import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ServicesProvider } from '../../../../app/services';
import { apiError, fakeClient } from '../../../../../test/fixtures';
import { requestKeys } from '../../shared/requestKeys';
import { useBulkDecide } from './api';

function setup<T>(hook: () => T, client: ReturnType<typeof fakeClient>) {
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
    const { result, invalidate } = setup(() => useBulkDecide(), client);
    const body = { decision: 'APPROVE' as const, items: [{ requestId: 'a', version: 1 }] };
    await expect(act(() => result.current.mutateAsync(body))).resolves.toEqual(response);
    expect(client.bulkDecide).toHaveBeenCalledWith(body, { actor: 'Test Reviewer' });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: requestKeys.all });
  });

  it('refreshes even when the whole call fails, since some items may have been applied', async () => {
    const client = fakeClient({ bulkDecide: vi.fn(async () => Promise.reject(apiError('NETWORK'))) });
    const { result, invalidate } = setup(() => useBulkDecide(), client);
    await expect(act(() => result.current.mutateAsync({ decision: 'DENY', justification: 'x', items: [{ requestId: 'a', version: 1 }] }))).rejects.toMatchObject({ code: 'NETWORK' });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: requestKeys.all });
  });
});
