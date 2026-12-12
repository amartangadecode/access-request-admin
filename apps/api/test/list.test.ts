import { describe, expect, it } from 'vitest';
import { makeRequest, setup } from './fixtures';

const ids = (body: { items: { requestId: string }[] }) => body.items.map((i) => i.requestId);

describe('GET /requests: filtering', () => {
  const records = [
    makeRequest({ requestId: 'a', status: 'PENDING', type: 'GRANT', riskFlags: ['SOD_CONFLICT'] }),
    makeRequest({ requestId: 'b', status: 'APPROVED', type: 'REVOKE', riskFlags: [] }),
    makeRequest({ requestId: 'c', status: 'PENDING', type: 'REVOKE', riskFlags: ['PRIVILEGED_ACCESS', 'SOD_CONFLICT'] }),
    makeRequest({ requestId: 'd', status: 'CANCELLED', type: 'GRANT', riskFlags: undefined }),
  ];

  it.each([
    ['status=PENDING', ['a', 'c']],
    ['type=REVOKE', ['b', 'c']],
    ['riskFlag=SOD_CONFLICT', ['a', 'c']],
    ['riskFlag=PRIVILEGED_ACCESS', ['c']],
    ['status=PENDING&type=REVOKE', ['c']],
    ['status=PENDING&type=GRANT&riskFlag=SOD_CONFLICT', ['a']],
    ['status=DENIED', []],
  ])('%s', async (qs, expected) => {
    const { api } = setup(records);
    const res = await api.get(`/requests?${qs}&sortBy=requester&sortDir=asc`);
    expect(res.status).toBe(200);
    expect(ids(res.body).sort()).toEqual(expected);
    expect(res.body.total).toBe(expected.length);
  });

  it('a record without a riskFlags field never matches a riskFlag filter and does not crash', async () => {
    const { api } = setup([makeRequest({ requestId: 'x', riskFlags: undefined })]);
    const res = await api.get('/requests?riskFlag=SOD_CONFLICT');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
  });

  it('accepts a risk flag the product has never heard of', async () => {
    const { api } = setup([makeRequest({ requestId: 'x', riskFlags: ['BRAND_NEW_FLAG'] })]);
    expect(ids((await api.get('/requests?riskFlag=BRAND_NEW_FLAG')).body)).toEqual(['x']);
  });
});

describe('GET /requests: search', () => {
  const records = [
    makeRequest({ requestId: 'ar-100', requester: { name: 'Priya Raman' }, resource: { name: 'Payroll Export' } }),
    makeRequest({ requestId: 'ar-200', requester: { name: 'Leo Park' }, resource: { name: 'Prod DB Admin' } }),
  ];

  it.each([
    ['priya', ['ar-100']],
    ['PAYROLL', ['ar-100']],
    ['db adm', ['ar-200']],
    ['AR-2', ['ar-200']],
    ['  priya  ', ['ar-100']],
    ['nobody', []],
  ])('"%s" matches case-insensitively on requester, resource or id', async (term, expected) => {
    const { api } = setup(records);
    expect(ids((await api.get('/requests').query({ search: term })).body)).toEqual(expected);
  });

  it('ignores accents both ways: "tomas" finds "Tomás", "Tomás" finds "Tomas"', async () => {
    const { api } = setup([
      makeRequest({ requestId: 'ar-300', requester: { name: 'Tomás Rivera' } }),
      makeRequest({ requestId: 'ar-400', requester: { name: 'Tomas Berg' } }),
    ]);
    expect(ids((await api.get('/requests').query({ search: 'tomas' })).body)).toEqual(['ar-300', 'ar-400']);
    expect(ids((await api.get('/requests').query({ search: 'TOMÁS' })).body)).toEqual(['ar-300', 'ar-400']);
  });

  it('a blank search is no filter', async () => {
    const { api } = setup(records);
    expect((await api.get('/requests?search=%20%20')).body.total).toBe(2);
  });

  it('combines with filters', async () => {
    const { api } = setup([...records, makeRequest({ requestId: 'ar-300', status: 'DENIED', requester: { name: 'Priya Raman' } })]);
    expect(ids((await api.get('/requests?search=priya&status=DENIED')).body)).toEqual(['ar-300']);
  });
});

describe('GET /requests: sorting', () => {
  const records = [
    makeRequest({
      requestId: 'r1',
      requestedAt: '2026-09-10T10:00:00Z',
      dueDate: '2026-09-20',
      requester: { name: 'carol' },
      resource: { name: 'Beta' },
      priority: 'LOW',
    }),
    makeRequest({
      requestId: 'r2',
      requestedAt: '2026-09-12T10:00:00Z',
      dueDate: undefined,
      requester: { name: 'Alice' },
      resource: { name: 'alpha' },
      priority: 'HIGH',
    }),
    makeRequest({
      requestId: 'r3',
      requestedAt: '2026-09-11T10:00:00Z',
      dueDate: '2026-09-18',
      requester: { name: 'bob' },
      resource: { name: 'Gamma' },
      priority: 'NORMAL',
    }),
  ];

  it('defaults to requestedAt desc', async () => {
    const { api } = setup(records);
    expect(ids((await api.get('/requests')).body)).toEqual(['r2', 'r3', 'r1']);
  });

  it.each([
    ['requestedAt', 'asc', ['r1', 'r3', 'r2']],
    ['requestedAt', 'desc', ['r2', 'r3', 'r1']],
    ['requester', 'asc', ['r2', 'r3', 'r1']],
    ['requester', 'desc', ['r1', 'r3', 'r2']],
    ['resource', 'asc', ['r2', 'r1', 'r3']],
    ['resource', 'desc', ['r3', 'r1', 'r2']],
    ['priority', 'asc', ['r1', 'r3', 'r2']],
    ['priority', 'desc', ['r2', 'r3', 'r1']],
    ['dueDate', 'asc', ['r3', 'r1', 'r2']],
    ['dueDate', 'desc', ['r1', 'r3', 'r2']],
  ])('sortBy=%s&sortDir=%s', async (sortBy, sortDir, expected) => {
    const { api } = setup(records);
    expect(ids((await api.get('/requests').query({ sortBy, sortDir })).body)).toEqual(expected);
  });

  it('text sorting ignores case (not ASCII order)', async () => {
    const { api } = setup(records);
    expect(
      (await api.get('/requests?sortBy=requester&sortDir=asc')).body.items.map((i: { requester: { name: string } }) => i.requester.name),
    ).toEqual(['Alice', 'bob', 'carol']);
  });

  it('priority sorts by rank, not alphabetically', async () => {
    const { api } = setup(records);
    expect((await api.get('/requests?sortBy=priority&sortDir=asc')).body.items.map((i: { priority: string }) => i.priority)).toEqual([
      'LOW',
      'NORMAL',
      'HIGH',
    ]);
  });

  it('missing due dates sort last in both directions', async () => {
    const { api } = setup(records);
    for (const dir of ['asc', 'desc']) {
      expect(ids((await api.get(`/requests?sortBy=dueDate&sortDir=${dir}`)).body).at(-1)).toBe('r2');
    }
  });

  it('ties break by requestId ascending, in either direction, so pages are stable', async () => {
    const tied = ['t3', 't1', 't2'].map((requestId) => makeRequest({ requestId, priority: 'HIGH' }));
    const { api } = setup(tied);
    expect(ids((await api.get('/requests?sortBy=priority&sortDir=asc')).body)).toEqual(['t1', 't2', 't3']);
    expect(ids((await api.get('/requests?sortBy=priority&sortDir=desc')).body)).toEqual(['t1', 't2', 't3']);
  });
});

describe('GET /requests: pagination', () => {
  const records = Array.from({ length: 130 }, (_, i) =>
    makeRequest({ requestId: `p${String(i).padStart(3, '0')}`, requestedAt: new Date(Date.UTC(2026, 8, 1, 0, i)).toISOString() }),
  );

  it('defaults to page 1 of 25', async () => {
    const { api } = setup(records);
    const { body } = await api.get('/requests');
    expect(body).toMatchObject({ page: 1, pageSize: 25, total: 130 });
    expect(body.items).toHaveLength(25);
  });

  it('returns the requested page without overlap', async () => {
    const { api } = setup(records);
    const p1 = ids((await api.get('/requests?pageSize=10&page=1')).body);
    const p2 = ids((await api.get('/requests?pageSize=10&page=2')).body);
    expect(p2).toHaveLength(10);
    expect(p1.filter((id) => p2.includes(id))).toEqual([]);
  });

  it('caps pageSize at 100 and reports the applied size', async () => {
    const { api } = setup(records);
    const { body } = await api.get('/requests?pageSize=500');
    expect(body.pageSize).toBe(100);
    expect(body.items).toHaveLength(100);
  });

  it('the last page holds the remainder', async () => {
    const { api } = setup(records);
    expect((await api.get('/requests?pageSize=50&page=3')).body.items).toHaveLength(30);
  });

  it('a page past the end returns no items and the real total', async () => {
    const { api } = setup(records);
    const { body } = await api.get('/requests?page=99');
    expect(body).toMatchObject({ items: [], page: 99, total: 130 });
  });

  it('total counts matches after filtering, not the whole store', async () => {
    const { api } = setup([...records.slice(0, 5), makeRequest({ status: 'DENIED' })]);
    expect((await api.get('/requests?status=DENIED')).body.total).toBe(1);
  });
});

describe('GET /requests: invalid parameters', () => {
  it.each([
    'status=OPEN',
    'type=BORROW',
    'sortBy=password',
    'sortDir=sideways',
    'page=0',
    'page=-1',
    'page=abc',
    'page=1.5',
    'pageSize=0',
    'pageSize=ten',
    'status=PENDING&status=DENIED',
  ])('%s → 400 BAD_REQUEST', async (qs) => {
    const { api } = setup([makeRequest()]);
    const res = await api.get(`/requests?${qs}`);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'BAD_REQUEST', message: expect.any(String) });
  });

  it('ignores unknown parameters', async () => {
    const { api } = setup([makeRequest()]);
    expect((await api.get('/requests?color=blue')).status).toBe(200);
  });
});

describe('GET /requests/:id', () => {
  it('returns the full record', async () => {
    const record = makeRequest({ requestId: 'ar-1', sodConflict: { conflictsWith: 'Payment Approval', policy: 'SoD-PAY-01' } });
    const { api } = setup([record]);
    const res = await api.get('/requests/ar-1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(record);
  });

  it('404s with NOT_FOUND for an unknown id', async () => {
    const { api } = setup([]);
    const res = await api.get('/requests/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NOT_FOUND');
  });
});

describe('unknown routes', () => {
  it('return the standard error shape', async () => {
    const { api } = setup([]);
    const res = await api.get('/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'NOT_FOUND', message: expect.any(String) });
  });
});
