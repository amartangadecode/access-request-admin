import { ApiError } from '@ara/api-client';
import type { AccessRequestsClient } from '@ara/api-client/access-requests';
import { memoryStorage } from '@ara/core/hooks';
import type { AccessRequest, ErrorCode } from '@ara/contracts/access-requests';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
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

export const apiError = (code: ErrorCode | 'NETWORK', status?: number, message = `${code} message`) =>
  new ApiError(code, message, status);

export function fakeClient(overrides: Partial<Record<keyof AccessRequestsClient, (...args: never[]) => unknown>> = {}): { [K in keyof AccessRequestsClient]: ReturnType<typeof vi.fn> } & AccessRequestsClient {
  return {
    listRequests: vi.fn(async () => ({ items: [], page: 1, pageSize: 25, total: 0 })),
    getRequest: vi.fn(),
    decide: vi.fn(),
    bulkDecide: vi.fn(),
    ...overrides,
  } as never;
}

export function renderWithServices(ui: ReactNode, overrides: Partial<Services> = {}) {
  const services: Services = {
    accessRequests: fakeClient(),
    queryStorage: memoryStorage(),
    now: () => new Date(2026, 8, 20, 12),
    currentUser: { name: 'Test Reviewer', role: 'Admin' },
    ...overrides,
  };
  return { ...render(<ServicesProvider services={services}>{ui}</ServicesProvider>), services };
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
