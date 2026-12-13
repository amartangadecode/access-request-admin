import { describe, expect, it } from 'vitest';
import type { DecisionValue } from '../src/contract/types';
import { isDecidable, isJustificationRequired, normalizeJustification, validateDecision } from '../src/rules';

type RiskFlag = string;

const flagged = { riskFlags: ['SOD_CONFLICT'] as RiskFlag[] };
const unknownFlag = { riskFlags: ['SOME_FUTURE_FLAG'] as RiskFlag[] };
const unflagged = { riskFlags: [] as RiskFlag[] };
const missingFlags = {};

describe('validateDecision', () => {
  it.each<[string, DecisionValue, { riskFlags?: RiskFlag[] }, string | undefined, boolean]>([
    ['deny with justification is valid', 'DENY', unflagged, 'No business need', true],
    ['deny without justification is rejected', 'DENY', unflagged, undefined, false],
    ['deny with empty justification is rejected', 'DENY', unflagged, '', false],
    ['deny with whitespace-only justification is rejected', 'DENY', unflagged, ' \n\t ', false],
    ['deny on a flagged request still needs justification', 'DENY', flagged, undefined, false],
    ['approve unflagged without justification is valid', 'APPROVE', unflagged, undefined, true],
    ['approve with no riskFlags field counts as unflagged', 'APPROVE', missingFlags, undefined, true],
    ['approve flagged without justification is rejected', 'APPROVE', flagged, undefined, false],
    ['approve flagged with whitespace justification is rejected', 'APPROVE', flagged, '   ', false],
    ['approve flagged with justification is valid', 'APPROVE', flagged, 'Compensating control', true],
    ['an unknown flag still counts as flagged', 'APPROVE', unknownFlag, undefined, false],
  ])('%s', (_name, decision, request, justification, ok) => {
    expect(validateDecision({ decision, justification }, request).ok).toBe(ok);
  });

  it('says which rule failed', () => {
    expect(validateDecision({ decision: 'DENY' }, unflagged)).toMatchObject({
      error: 'JUSTIFICATION_REQUIRED',
      message: expect.stringMatching(/deny/i),
    });
    expect(validateDecision({ decision: 'APPROVE' }, flagged)).toMatchObject({ message: expect.stringMatching(/risk-flagged/i) });
  });
});

describe('helpers', () => {
  it('isJustificationRequired: deny always, approve only when flagged (a missing riskFlags field is unflagged)', () => {
    expect(isJustificationRequired('DENY', unflagged)).toBe(true);
    expect(isJustificationRequired('APPROVE', unflagged)).toBe(false);
    expect(isJustificationRequired('APPROVE', flagged)).toBe(true);
    expect(isJustificationRequired('APPROVE', missingFlags)).toBe(false);
  });

  it.each(['PENDING', 'APPROVED', 'DENIED', 'CANCELLED'] as const)('isDecidable(%s)', (status) => {
    expect(isDecidable({ status })).toBe(status === 'PENDING');
  });

  it('normalizeJustification trims and maps blank to undefined', () => {
    expect(normalizeJustification('  ok  ')).toBe('ok');
    expect(normalizeJustification('   ')).toBeUndefined();
    expect(normalizeJustification(null)).toBeUndefined();
  });
});
