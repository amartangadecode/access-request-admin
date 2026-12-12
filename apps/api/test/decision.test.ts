import { describe, expect, it } from 'vitest';
import { FIXED_NOW, makeRequest, setup } from './fixtures';

const decide = (api: ReturnType<typeof setup>['api'], id: string, body: unknown) =>
  api.post(`/requests/${id}/decision`).send(body as object);

describe('POST /requests/:id/decision: success', () => {
  it('approves: status, version+1, decision record and DECIDED history', async () => {
    const { api } = setup([makeRequest({ requestId: 'ar-1' })]);
    const res = await decide(api, 'ar-1', { decision: 'APPROVE', version: 1 }).set('X-Actor', 'M. Smith');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'APPROVED',
      version: 2,
      decision: { outcome: 'APPROVED', decidedBy: 'M. Smith', decidedAt: FIXED_NOW.toISOString() },
    });
    expect(res.body.history.at(-1)).toEqual({ at: FIXED_NOW.toISOString(), event: 'DECIDED', actor: 'M. Smith' });
    expect(res.body.history).toHaveLength(2);
  });

  it('denies with a trimmed justification', async () => {
    const { api } = setup([makeRequest({ requestId: 'ar-1' })]);
    const res = await decide(api, 'ar-1', { decision: 'DENY', justification: '  No business need  ', version: 1 });
    expect(res.body).toMatchObject({ status: 'DENIED', decision: { outcome: 'DENIED', justification: 'No business need' } });
  });

  it('falls back to the default actor without an X-Actor header', async () => {
    const { api } = setup([makeRequest({ requestId: 'ar-1' })]);
    const res = await decide(api, 'ar-1', { decision: 'APPROVE', version: 1 });
    expect(res.body.decision.decidedBy).toBe('Test Admin');
  });

  it('persists: a later GET reflects the decision', async () => {
    const { api } = setup([makeRequest({ requestId: 'ar-1' })]);
    await decide(api, 'ar-1', { decision: 'APPROVE', version: 1 });
    expect((await api.get('/requests/ar-1')).body).toMatchObject({ status: 'APPROVED', version: 2 });
  });

  it.each([
    ['empty riskFlags', { riskFlags: [] }],
    ['no riskFlags field', { riskFlags: undefined }],
  ])('approves an unflagged request (%s) without a justification', async (_name, overrides) => {
    const { api } = setup([makeRequest({ requestId: 'ar-1', ...overrides })]);
    expect((await decide(api, 'ar-1', { decision: 'APPROVE', version: 1 })).status).toBe(200);
  });

  it('approves a flagged request with a justification', async () => {
    const { api } = setup([makeRequest({ requestId: 'ar-1', riskFlags: ['SOD_CONFLICT'] })]);
    expect((await decide(api, 'ar-1', { decision: 'APPROVE', justification: 'Compensating control', version: 1 })).status).toBe(200);
  });
});

describe('POST /requests/:id/decision: 409', () => {
  it('STALE_VERSION when the sent version does not match, leaving the record unchanged', async () => {
    const record = makeRequest({ requestId: 'ar-1', version: 3 });
    const { api } = setup([record]);
    const res = await decide(api, 'ar-1', { decision: 'APPROVE', version: 2 });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'STALE_VERSION', message: expect.stringContaining('version') });
    expect((await api.get('/requests/ar-1')).body).toEqual(record);
  });

  it.each(['APPROVED', 'DENIED', 'CANCELLED'] as const)('ALREADY_DECIDED for a %s request', async (status) => {
    const { api } = setup([makeRequest({ requestId: 'ar-1', status, version: 1 })]);
    const res = await decide(api, 'ar-1', { decision: 'DENY', justification: 'x', version: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('ALREADY_DECIDED');
  });

  it('ALREADY_DECIDED wins over STALE_VERSION when both apply', async () => {
    const { api } = setup([makeRequest({ requestId: 'ar-1', status: 'APPROVED', version: 2 })]);
    const res = await decide(api, 'ar-1', { decision: 'APPROVE', version: 1 });
    expect(res.body.error).toBe('ALREADY_DECIDED');
  });

  it('two decisions on the same version: the first wins, the second gets 409', async () => {
    const { api } = setup([makeRequest({ requestId: 'ar-1' })]);
    const first = await decide(api, 'ar-1', { decision: 'APPROVE', version: 1 });
    const second = await decide(api, 'ar-1', { decision: 'DENY', justification: 'No', version: 1 });
    expect(first.status).toBe(200);
    expect(second.status).toBe(409);
    expect(second.body.error).toBe('ALREADY_DECIDED');
    expect((await api.get('/requests/ar-1')).body.status).toBe('APPROVED');
  });

  it('two concurrent decisions on the same version: exactly one succeeds', async () => {
    const { api } = setup([makeRequest({ requestId: 'ar-1' })]);
    const results = await Promise.all([
      decide(api, 'ar-1', { decision: 'APPROVE', version: 1 }),
      decide(api, 'ar-1', { decision: 'DENY', justification: 'No', version: 1 }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });
});

describe('POST /requests/:id/decision: 422', () => {
  it.each([
    ['DENY without justification', {}, { decision: 'DENY', version: 1 }],
    ['DENY with empty justification', {}, { decision: 'DENY', justification: '', version: 1 }],
    ['DENY with whitespace justification', {}, { decision: 'DENY', justification: '   \n ', version: 1 }],
    ['APPROVE flagged without justification', { riskFlags: ['SOD_CONFLICT'] }, { decision: 'APPROVE', version: 1 }],
    [
      'APPROVE flagged with whitespace justification',
      { riskFlags: ['DORMANT_90D'] },
      { decision: 'APPROVE', justification: ' ', version: 1 },
    ],
    ['APPROVE with an unknown flag and no justification', { riskFlags: ['NEW_THING'] }, { decision: 'APPROVE', version: 1 }],
  ])('%s → JUSTIFICATION_REQUIRED, record unchanged', async (_name, overrides, body) => {
    const record = makeRequest({ requestId: 'ar-1', ...overrides });
    const { api } = setup([record]);
    const res = await decide(api, 'ar-1', body);
    expect(res.status).toBe(422);
    expect(res.body).toEqual({ error: 'JUSTIFICATION_REQUIRED', message: expect.any(String) });
    expect((await api.get('/requests/ar-1')).body).toEqual(record);
  });

  it('a stale version is reported before a missing justification', async () => {
    const { api } = setup([makeRequest({ requestId: 'ar-1', version: 2 })]);
    expect((await decide(api, 'ar-1', { decision: 'DENY', version: 1 })).body.error).toBe('STALE_VERSION');
  });
});

describe('POST /requests/:id/decision: 400 and 404', () => {
  it.each([
    ['unknown decision', { decision: 'MAYBE', version: 1 }],
    ['lowercase decision', { decision: 'approve', version: 1 }],
    ['missing decision', { version: 1 }],
    ['missing version', { decision: 'APPROVE' }],
    ['version as string', { decision: 'APPROVE', version: '1' }],
    ['version zero', { decision: 'APPROVE', version: 0 }],
    ['fractional version', { decision: 'APPROVE', version: 1.5 }],
    ['non-string justification', { decision: 'DENY', justification: 42, version: 1 }],
    ['array body', [{ decision: 'APPROVE', version: 1 }]],
  ])('%s → 400 BAD_REQUEST', async (_name, body) => {
    const { api } = setup([makeRequest({ requestId: 'ar-1' })]);
    const res = await decide(api, 'ar-1', body);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('BAD_REQUEST');
  });

  it('invalid JSON → 400 BAD_REQUEST', async () => {
    const { api } = setup([makeRequest({ requestId: 'ar-1' })]);
    const res = await api.post('/requests/ar-1/decision').set('Content-Type', 'application/json').send('{"decision":');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('BAD_REQUEST');
  });

  it('no body → 400 BAD_REQUEST', async () => {
    const { api } = setup([makeRequest({ requestId: 'ar-1' })]);
    expect((await api.post('/requests/ar-1/decision')).status).toBe(400);
  });

  it('unknown id → 404 NOT_FOUND', async () => {
    const { api } = setup([]);
    const res = await decide(api, 'missing', { decision: 'APPROVE', version: 1 });
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NOT_FOUND');
  });
});
