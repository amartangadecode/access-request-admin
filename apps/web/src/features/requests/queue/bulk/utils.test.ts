import type { BulkResult } from '@ping/api-client/access-requests';
import { describe, expect, it } from 'vitest';
import { bulkJustificationError, bulkNeedsJustification, failureReason, summarize } from './utils';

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
