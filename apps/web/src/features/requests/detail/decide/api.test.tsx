import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ServicesProvider } from '../../../../app/services';
import { apiError, fakeClient, makeRequest } from '../../../../../test/fixtures';
import { requestKeys } from '../../shared/requestKeys';
import { useDecideRequest } from './api';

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

describe('useDecideRequest', () => {
  it('sends the decision as the current user, caches the server record and refreshes request data', async () => {
    const updated = makeRequest({ requestId: 'ar-1', status: 'APPROVED', version: 2 });
    const client = fakeClient({ decide: vi.fn(async () => updated) });
    const { result, queryClient, invalidate } = setup(() => useDecideRequest(), client);
    await act(() => result.current.mutateAsync({ requestId: 'ar-1', body: { decision: 'APPROVE', version: 1 } }));
    expect(client.decide).toHaveBeenCalledWith('ar-1', { decision: 'APPROVE', version: 1 }, { actor: 'Test Reviewer' });
    expect(queryClient.getQueryData(requestKeys.detail('ar-1'))).toEqual(updated);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: requestKeys.all });
  });

  it('on failure passes the error to the caller and leaves the cache alone', async () => {
    const client = fakeClient({ decide: vi.fn(async () => Promise.reject(apiError('STALE_VERSION', 409))) });
    const { result, queryClient, invalidate } = setup(() => useDecideRequest(), client);
    await expect(act(() => result.current.mutateAsync({ requestId: 'ar-1', body: { decision: 'DENY', justification: 'x', version: 1 } }))).rejects.toMatchObject({ code: 'STALE_VERSION' });
    expect(queryClient.getQueryData(requestKeys.detail('ar-1'))).toBeUndefined();
    expect(invalidate).not.toHaveBeenCalled();
  });
});
