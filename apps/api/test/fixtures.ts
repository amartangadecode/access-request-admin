import type { AccessRequest } from '@ara/contracts/access-requests';
import request from 'supertest';
import { createApp } from '../src/app';
import { createStore } from '../src/store';

let seq = 0;

/** A valid pending request; override only what a test cares about. */
export function makeRequest(overrides: Partial<AccessRequest> = {}): AccessRequest {
  seq += 1;
  const requestId = overrides.requestId ?? `ar-${String(seq).padStart(5, '0')}`;
  return {
    requestId,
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

export const FIXED_NOW = new Date('2026-10-01T12:00:00.000Z');

/** A fresh app over the given records, with a fixed clock. */
export function setup(records: AccessRequest[]) {
  const store = createStore(records);
  const app = createApp({ store, now: () => FIXED_NOW, defaultActor: 'Test Admin' });
  return { api: request(app), store };
}
