import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { headersMiddleware } from '@ping/api-client';
import { createAccessRequestsClient, type AccessRequestsClient } from '@ping/api-client/access-requests';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createStore } from '../src/store';
import { makeRequest } from './fixtures';

// The generated client against the real server over HTTP: proves the spec,
// the server and the client agree end to end.
describe('api-client ↔ api contract', () => {
  let server: Server;
  let client: AccessRequestsClient;

  beforeAll(async () => {
    const store = createStore([
      makeRequest({ requestId: 'ar-1', priority: 'HIGH' }),
      makeRequest({ requestId: 'ar-2', status: 'APPROVED', version: 2 }),
      makeRequest({ requestId: 'ar-3', riskFlags: ['SOD_CONFLICT'] }),
    ]);
    server = createApp({ store, defaultActor: 'Contract Test' }).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    client = createAccessRequestsClient({
      baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      middleware: [headersMiddleware(() => ({ 'X-Actor': 'M. Smith' }))],
    });
  });

  afterAll(() => new Promise((resolve) => server.close(resolve)));

  it('lists with filters and sort', async () => {
    const page = await client.listRequests({ status: 'PENDING', sortBy: 'priority', sortDir: 'desc' });
    expect(page.items.map((r) => r.requestId)).toEqual(['ar-1', 'ar-3']);
    expect(page.total).toBe(2);
  });

  it('gets one request', async () => {
    expect((await client.getRequest('ar-1')).priority).toBe('HIGH');
  });

  it('decides, recording the actor sent by the identity middleware', async () => {
    const updated = await client.decide('ar-1', { decision: 'APPROVE', version: 1 });
    expect(updated).toMatchObject({ status: 'APPROVED', version: 2, decision: { decidedBy: 'M. Smith' } });
  });

  it.each([
    ['ar-2', { decision: 'APPROVE' as const, version: 2 }, 'ALREADY_DECIDED', 409],
    ['ar-3', { decision: 'APPROVE' as const, version: 9 }, 'STALE_VERSION', 409],
    ['ar-3', { decision: 'APPROVE' as const, version: 1 }, 'JUSTIFICATION_REQUIRED', 422],
    ['nope', { decision: 'APPROVE' as const, version: 1 }, 'NOT_FOUND', 404],
  ])('surfaces %s → %s as a typed error', async (id, body, code, status) => {
    await expect(client.decide(id, body)).rejects.toMatchObject({ code, status });
  });

  it('surfaces a 400 for an invalid query', async () => {
    // @ts-expect-error: the generated types reject this at compile time; the server must still refuse it.
    await expect(client.listRequests({ status: 'OPEN' })).rejects.toMatchObject({ code: 'BAD_REQUEST', status: 400 });
  });

  it('bulk-decides with per-item results', async () => {
    const { results } = await client.bulkDecide({
      decision: 'DENY',
      justification: 'Cleanup',
      items: [
        { requestId: 'ar-3', version: 1 },
        { requestId: 'ar-2', version: 2 },
      ],
    });
    expect(results).toEqual([
      { requestId: 'ar-3', outcome: 'SUCCESS' },
      { requestId: 'ar-2', outcome: 'FAILED', reason: 'ALREADY_DECIDED' },
    ]);
  });

  it('reports NETWORK when the service is unreachable', async () => {
    const offline = createAccessRequestsClient({ baseUrl: 'http://127.0.0.1:1' });
    await expect(offline.listRequests()).rejects.toMatchObject({ code: 'NETWORK' });
  });
});
