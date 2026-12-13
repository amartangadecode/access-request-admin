import { REQUEST_STATUS, REQUEST_TYPE, type BulkResult } from '@ping/api-client/access-requests';
import { describe, expect, it } from 'vitest';
import { readQueryState, toQueryParams } from '@ping/core/composite/QueryTable';
import { applyChange, queryKey, toRequest } from './utils';
import { DEFAULT_QUEUE_QUERY, QUEUE_QUERY_CONFIG } from './config/queueConfig';
import type { QueueQuery } from './QueuePage.types';
import { setParams } from '@ping/core/url';
import { bulkJustificationError, bulkNeedsJustification, failureReason, summarize } from './utils';

describe('applyChange', () => {
  const base: QueueQuery = { ...DEFAULT_QUEUE_QUERY, filters: { status: 'PENDING', search: 'pay' }, page: 3 };

  it.each([
    ['filters', { type: 'filters', filters: { status: 'DENIED' } }],
    ['sort', { type: 'sort', sort: { columnId: 'priority', direction: 'desc' } }],
    ['pageSize', { type: 'pageSize', pageSize: 50 }],
  ] as const)('a %s change goes back to page 1', (_name, change) => {
    expect(applyChange(base, change).page).toBe(1);
  });

  it('paging keeps filters, sort and page size', () => {
    expect(applyChange(base, { type: 'page', page: 4 })).toEqual({ ...base, page: 4 });
  });

  it('drops unset and empty filters', () => {
    expect(applyChange(base, { type: 'filters', filters: { status: undefined, search: '', type: 'GRANT' } }).filters).toEqual({
      type: 'GRANT',
    });
  });
});

describe('queryKey', () => {
  it('is the same for equal states regardless of filter order, and differs otherwise', () => {
    const a: QueueQuery = { ...DEFAULT_QUEUE_QUERY, filters: { status: REQUEST_STATUS.PENDING, type: REQUEST_TYPE.GRANT } };
    const b: QueueQuery = { ...DEFAULT_QUEUE_QUERY, filters: { type: REQUEST_TYPE.GRANT, status: REQUEST_STATUS.PENDING } };
    expect(queryKey(a)).toBe(queryKey(b));
    expect(queryKey(a)).not.toBe(queryKey({ ...a, page: 2 }));
  });
});

describe('toRequest', () => {
  it('maps filters, sort and paging to API params, leaving unset filters out', () => {
    expect(
      toRequest({
        filters: { status: 'PENDING', search: 'pay' },
        sort: { columnId: 'dueDate', direction: 'asc' },
        page: 2,
        pageSize: 25,
      }),
    ).toEqual({
      status: 'PENDING',
      type: undefined,
      riskFlag: undefined,
      search: 'pay',
      sortBy: 'dueDate',
      sortDir: 'asc',
      page: 2,
      pageSize: 25,
    });
  });
});

const read = (search: string) => readQueryState(new URLSearchParams(search), QUEUE_QUERY_CONFIG);
const write = (query: QueueQuery, current = '') =>
  setParams(new URLSearchParams(current), toQueryParams(query, QUEUE_QUERY_CONFIG)).toString();

describe('queue query from the URL', () => {
  it('an empty URL is the triage default: pending, most urgent first, 10 per page', () => {
    expect(read('')).toEqual(DEFAULT_QUEUE_QUERY);
    expect(DEFAULT_QUEUE_QUERY).toMatchObject({
      filters: { status: 'PENDING' },
      sort: { columnId: 'dueDate', direction: 'asc' },
      pageSize: 10,
    });
  });

  it('reads every part of a valid URL', () => {
    expect(read('search=pay&status=DENIED&type=REVOKE&riskFlag=SOD_CONFLICT&sortBy=priority&sortDir=desc&page=3&pageSize=50')).toEqual({
      filters: { search: 'pay', status: 'DENIED', type: 'REVOKE', riskFlag: 'SOD_CONFLICT' },
      sort: { columnId: 'priority', direction: 'desc' },
      page: 3,
      pageSize: 50,
    });
  });

  it.each([
    ['page=0', { page: 1 }],
    ['page=-2', { page: 1 }],
    ['page=abc', { page: 1 }],
    ['page=2.5', { page: 1 }],
    ['pageSize=1000', { pageSize: 10 }],
    ['pageSize=30', { pageSize: 10 }],
    ['sortBy=password', { sort: { columnId: 'dueDate', direction: 'asc' } }],
    ['sortDir=sideways', { sort: { columnId: 'dueDate', direction: 'asc' } }],
    ['sortBy=requester', { sort: { columnId: 'requester', direction: 'asc' } }],
  ])('falls back to defaults for garbage: %s', (search, expected) => {
    expect(read(search)).toMatchObject(expected);
  });

  it('unknown filter values fall back (status → default, others → not filtered)', () => {
    expect(read('status=DELETED&type=BORROW&riskFlag=MADE_UP').filters).toEqual({ status: 'PENDING' });
  });

  it('`status=` (present but empty) means all statuses, overriding the default', () => {
    expect(read('status=').filters).toEqual({});
  });

  it('trims search and ignores a blank one', () => {
    expect(read('search=%20%20pay%20').filters.search).toBe('pay');
    expect(read('search=%20%20').filters).not.toHaveProperty('search');
  });

  it('ignores params that are not part of the queue', () => {
    expect(read('selected=ar-1&now=2026-09-20&evil=1')).toEqual(DEFAULT_QUEUE_QUERY);
  });
});

describe('queue query to the URL', () => {
  it('the default view has a clean URL', () => {
    expect(write(DEFAULT_QUEUE_QUERY)).toBe('');
  });

  it('writes only what differs from the default', () => {
    expect(write({ ...DEFAULT_QUEUE_QUERY, filters: { status: 'PENDING', type: 'GRANT' }, page: 2 })).toBe('type=GRANT&page=2');
  });

  it('clearing the status writes `status=` so a reload keeps it cleared', () => {
    const cleared = { ...DEFAULT_QUEUE_QUERY, filters: {} };
    expect(write(cleared)).toBe('status=');
    expect(read(write(cleared)).filters).toEqual({});
  });

  it('round-trips through the URL', () => {
    const state: QueueQuery = {
      filters: { search: 'pay roll', status: 'APPROVED', riskFlag: 'DORMANT_90D' },
      sort: { columnId: 'requester', direction: 'desc' },
      page: 4,
      pageSize: 25,
    };
    expect(read(write(state))).toEqual(state);
  });

  it('keeps params that belong to others (e.g. the open request)', () => {
    expect(write({ ...DEFAULT_QUEUE_QUERY, page: 2 }, 'selected=ar-1&page=7')).toBe('selected=ar-1&page=2');
  });
});

const flagged = { riskFlags: ['SOD_CONFLICT'] };
const clean = { riskFlags: [] };

describe('bulk justification rule', () => {
  it.each([
    ['deny without justification', 'DENY', [clean], '', /required to deny/],
    ['deny with whitespace only', 'DENY', [clean], '   ', /required to deny/],
    ['approve unflagged without justification', 'APPROVE', [clean, clean], '', undefined],
    ['approve with one flagged item', 'APPROVE', [clean, flagged], '', /1 of the selected requests is risk-flagged/],
    ['approve with two flagged items', 'APPROVE', [flagged, flagged], '', /2 of the selected requests are risk-flagged/],
    ['approve flagged with justification', 'APPROVE', [flagged], 'Reviewed', undefined],
  ] as const)('%s', (_name, decision, requests, justification, expected) => {
    const error = bulkJustificationError(decision, [...requests], justification);
    if (expected) expect(error).toMatch(expected);
    else expect(error).toBeUndefined();
  });

  it('bulkNeedsJustification mirrors it', () => {
    expect(bulkNeedsJustification('APPROVE', [clean])).toBe(false);
    expect(bulkNeedsJustification('APPROVE', [clean, flagged])).toBe(true);
    expect(bulkNeedsJustification('DENY', [clean])).toBe(true);
  });
});

describe('summarize', () => {
  const ok = (id: string): BulkResult => ({ requestId: id, outcome: 'SUCCESS' });
  const fail = (id: string): BulkResult => ({ requestId: id, outcome: 'FAILED', reason: 'ALREADY_DECIDED' });

  it('counts successes out of the batch', () => {
    expect(summarize([ok('a'), fail('b'), ok('c')], 'APPROVE')).toBe('2 of 3 approved.');
    expect(summarize([fail('a')], 'DENY')).toBe('0 of 1 denied.');
  });

  it('says "All" when every item succeeded', () => {
    expect(summarize([ok('a'), ok('b')], 'DENY')).toBe('All 2 denied.');
  });

  it('explains every known failure reason and falls back for unknown ones', () => {
    expect(failureReason('STALE_VERSION')).toMatch(/Changed since you loaded it/);
    expect(failureReason('ALREADY_DECIDED')).toMatch(/Already decided/);
    expect(failureReason('SOMETHING_NEW')).toBe('Could not be decided');
  });
});
