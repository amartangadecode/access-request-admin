import { describe, expect, it } from 'vitest';
import { makeRequest, setup } from './fixtures';

const bulk = (api: ReturnType<typeof setup>['api'], body: unknown) => api.post('/requests/bulk-decision').send(body as object);

describe('POST /requests/bulk-decision', () => {
  it('applies each item independently and reports per-item results in order', async () => {
    const { api } = setup([
      makeRequest({ requestId: 'ok' }),
      makeRequest({ requestId: 'decided', status: 'APPROVED', version: 2 }),
      makeRequest({ requestId: 'stale', version: 3 }),
      makeRequest({ requestId: 'flagged', riskFlags: ['SOD_CONFLICT'] }),
    ]);
    const res = await bulk(api, {
      decision: 'APPROVE',
      items: [
        { requestId: 'ok', version: 1 },
        { requestId: 'decided', version: 2 },
        { requestId: 'stale', version: 1 },
        { requestId: 'flagged', version: 1 },
        { requestId: 'ghost', version: 1 },
      ],
    });
    expect(res.status).toBe(200);
    expect(res.body.results).toEqual([
      { requestId: 'ok', outcome: 'SUCCESS' },
      { requestId: 'decided', outcome: 'FAILED', reason: 'ALREADY_DECIDED' },
      { requestId: 'stale', outcome: 'FAILED', reason: 'STALE_VERSION' },
      { requestId: 'flagged', outcome: 'FAILED', reason: 'JUSTIFICATION_REQUIRED' },
      { requestId: 'ghost', outcome: 'FAILED', reason: 'NOT_FOUND' },
    ]);
  });

  it('successes are persisted and failures leave records untouched', async () => {
    const { api } = setup([makeRequest({ requestId: 'a' }), makeRequest({ requestId: 'b', version: 4 })]);
    await bulk(api, {
      decision: 'DENY',
      justification: 'Cleanup',
      items: [
        { requestId: 'a', version: 1 },
        { requestId: 'b', version: 1 },
      ],
    });
    expect((await api.get('/requests/a')).body).toMatchObject({ status: 'DENIED', version: 2 });
    expect((await api.get('/requests/b')).body).toMatchObject({ status: 'PENDING', version: 4 });
  });

  it('a duplicate id in one batch succeeds once, then fails as ALREADY_DECIDED', async () => {
    const { api } = setup([makeRequest({ requestId: 'a' })]);
    const res = await bulk(api, {
      decision: 'APPROVE',
      items: [
        { requestId: 'a', version: 1 },
        { requestId: 'a', version: 1 },
      ],
    });
    expect(res.body.results.map((r: { outcome: string }) => r.outcome)).toEqual(['SUCCESS', 'FAILED']);
    expect(res.body.results[1].reason).toBe('ALREADY_DECIDED');
  });

  it('deny without justification fails every item with JUSTIFICATION_REQUIRED', async () => {
    const { api } = setup([makeRequest({ requestId: 'a' }), makeRequest({ requestId: 'b' })]);
    const res = await bulk(api, {
      decision: 'DENY',
      items: [
        { requestId: 'a', version: 1 },
        { requestId: 'b', version: 1 },
      ],
    });
    expect(res.body.results.every((r: { reason?: string }) => r.reason === 'JUSTIFICATION_REQUIRED')).toBe(true);
  });

  it.each([
    ['empty items', { decision: 'APPROVE', items: [] }],
    ['missing items', { decision: 'APPROVE' }],
    ['bad decision', { decision: 'NOPE', items: [{ requestId: 'a', version: 1 }] }],
    ['item without version', { decision: 'APPROVE', items: [{ requestId: 'a' }] }],
    ['item with numeric id', { decision: 'APPROVE', items: [{ requestId: 7, version: 1 }] }],
    ['too many items', { decision: 'APPROVE', items: Array.from({ length: 101 }, (_, i) => ({ requestId: `r${i}`, version: 1 })) }],
  ])('%s → 400 BAD_REQUEST, nothing applied', async (_name, body) => {
    const { api } = setup([makeRequest({ requestId: 'a' })]);
    const res = await bulk(api, body);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('BAD_REQUEST');
    expect((await api.get('/requests/a')).body.status).toBe('PENDING');
  });
});
