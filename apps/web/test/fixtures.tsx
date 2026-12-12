import { ApiError } from '@ping/api-client';
import type { AccessRequestsClient } from '@ping/api-client/access-requests';
import type { AccessRequest, ErrorCode } from '@ping/api-client/access-requests';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider, type DataRouter } from 'react-router';
import { vi } from 'vitest';
import { ServicesProvider, type Services } from '../src/app/services';

let seq = 0;

export function makeRequest(overrides: Partial<AccessRequest> = {}): AccessRequest {
  seq += 1;
  return {
    requestId: `ar-${10000 + seq}`,
    type: 'GRANT',
    status: 'PENDING',
    priority: 'NORMAL',
    requester: { name: 'Dana Whitfield', department: 'Finance', manager: 'A. Okafor' },
    resource: { name: 'Payment Initiation', system: 'ERP-Prod', type: 'ENTITLEMENT' },
    requesterJustification: 'Quarter-end cover.',
    riskFlags: [],
    requestedAt: '2026-09-14T09:12:00Z',
    dueDate: '2026-09-28',
    version: 1,
    decision: null,
    history: [{ at: '2026-09-14T09:12:00Z', event: 'REQUESTED', actor: 'Dana Whitfield' }],
    ...overrides,
  };
}

export const apiError = (code: ErrorCode | 'NETWORK', status?: number, message = `${code} message`) => new ApiError(code, message, status);

export function fakeClient(
  overrides: Partial<Record<keyof AccessRequestsClient, (...args: never[]) => unknown>> = {},
): { [K in keyof AccessRequestsClient]: ReturnType<typeof vi.fn> } & AccessRequestsClient {
  return {
    listRequests: vi.fn(async () => ({ items: [], page: 1, pageSize: 25, total: 0 })),
    getRequest: vi.fn(),
    decide: vi.fn(),
    bulkDecide: vi.fn(),
    ...overrides,
  } as never;
}

/**
 * Renders inside the services context and a fresh query cache, and by default
 * inside a memory router at `url` (state lives in the URL, so tests start
 * from one and read it back via `search()`). Pass `{ router: false }` when the
 * UI brings its own router.
 */
export function renderWithServices(
  ui: ReactNode,
  overrides: Partial<Services> = {},
  { router: withRouter = true, url = '/requests' }: { router?: boolean; url?: string } = {},
) {
  const services: Services = {
    accessRequests: fakeClient(),
    ...overrides,
  };
  // A fresh cache per test; no retries, so error states appear immediately.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const router: DataRouter | undefined = withRouter
    ? createMemoryRouter([{ path: '*', element: ui }], { initialEntries: [url] })
    : undefined;
  return {
    ...render(
      <QueryClientProvider client={queryClient}>
        <ServicesProvider services={services}>{router ? <RouterProvider router={router} /> : ui}</ServicesProvider>
      </QueryClientProvider>,
    ),
    services,
    queryClient,
    router,
    /** The current query string, without "?". */
    search: () => router?.state.location.search.replace(/^\?/, '') ?? '',
  };
}

/** A promise the test resolves or rejects by hand. */
export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
