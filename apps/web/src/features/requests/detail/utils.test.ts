import { describe, expect, it } from 'vitest';
import { makeRequest } from '../../../../test/fixtures';
import { conflictAlert, conflictKind, failureMessage, isConflict } from './utils';

describe('isConflict', () => {
  it('only the two 409 codes are conflicts', () => {
    expect(isConflict('ALREADY_DECIDED')).toBe(true);
    expect(isConflict('STALE_VERSION')).toBe(true);
    expect(isConflict('JUSTIFICATION_REQUIRED')).toBe(false);
    expect(isConflict(undefined)).toBe(false);
  });
});

describe('conflictKind', () => {
  it('a stale version that is no longer pending was in fact decided', () => {
    expect(conflictKind('STALE_VERSION', makeRequest({ status: 'APPROVED' }))).toBe('ALREADY_DECIDED');
  });

  it('a stale version still pending can be resubmitted; unknown latest keeps the code', () => {
    expect(conflictKind('STALE_VERSION', makeRequest({ status: 'PENDING' }))).toBe('STALE_VERSION');
    expect(conflictKind('STALE_VERSION', undefined)).toBe('STALE_VERSION');
  });
});

describe('failureMessage', () => {
  it('explains a missing request, otherwise points at the connection', () => {
    expect(failureMessage('NOT_FOUND')).toBe('This request no longer exists.');
    expect(failureMessage(undefined)).toBe('Check your connection and try again.');
  });
});

describe('conflictAlert', () => {
  it('a stale version is a warning: check the latest and resubmit', () => {
    expect(conflictAlert('STALE_VERSION', makeRequest())).toMatchObject({
      tone: 'warning',
      title: expect.stringMatching(/changed while you were reviewing/),
    });
  });

  it('already decided is final and says who decided it', () => {
    const decided = makeRequest({
      status: 'APPROVED',
      decision: { outcome: 'APPROVED', decidedBy: 'M. Smith', decidedAt: '2026-09-20T10:00:00Z' },
    });
    expect(conflictAlert('ALREADY_DECIDED', decided)).toMatchObject({
      tone: 'danger',
      message: expect.stringMatching(/^M\. Smith already approved this request on/),
    });
  });
});
