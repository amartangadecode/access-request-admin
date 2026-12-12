import { describe, expect, it } from 'vitest';
import {
  KNOWN_RISK_FLAGS,
  priorityLabel,
  priorityTone,
  RISK_FLAG,
  riskFlagDescription,
  riskFlagLabel,
  riskFlagTone,
  statusLabel,
  statusTone,
  typeLabel,
  requestUrgency,
} from './mappers';

describe('mappers', () => {
  it('words and colors every known status', () => {
    expect([statusLabel('PENDING'), statusTone('PENDING')]).toEqual(['Pending', 'info']);
    expect([statusLabel('APPROVED'), statusTone('APPROVED')]).toEqual(['Approved', 'success']);
    expect([statusLabel('DENIED'), statusTone('DENIED')]).toEqual(['Denied', 'danger']);
    expect([statusLabel('CANCELLED'), statusTone('CANCELLED')]).toEqual(['Cancelled', 'neutral']);
  });

  it('maps priorities and types', () => {
    expect([priorityLabel('HIGH'), priorityTone('HIGH')]).toEqual(['High', 'warning']);
    expect(typeLabel('REVOKE')).toBe('Revoke');
  });

  it('shows unknown values humanized and neutral, never dropped', () => {
    expect([statusLabel('ON_HOLD'), statusTone('ON_HOLD')]).toEqual(['On hold', 'neutral']);
    expect([riskFlagLabel('BRAND_NEW_FLAG'), riskFlagTone('BRAND_NEW_FLAG')]).toEqual(['Brand new flag', 'neutral']);
    expect(riskFlagDescription('BRAND_NEW_FLAG')).toBeUndefined();
  });

  it('SoD conflict is danger; other known flags are warnings with a description', () => {
    expect(riskFlagTone(RISK_FLAG.SOD_CONFLICT)).toBe('danger');
    expect(riskFlagTone(RISK_FLAG.PRIVILEGED_ACCESS)).toBe('warning');
    for (const flag of KNOWN_RISK_FLAGS) expect(riskFlagDescription(flag)).toBeTruthy();
  });
});

// The date maths is tested in core (@ping/core/date); this is the domain rule on top. "Now" is pinned in test/setup.ts.
describe('requestUrgency', () => {
  it('a pending request is urgent by its due date', () => {
    expect(requestUrgency({ status: 'PENDING', dueDate: '2026-09-19' })).toBe('overdue');
    expect(requestUrgency({ status: 'PENDING', dueDate: '2026-09-22' })).toBe('dueSoon');
  });

  it.each(['APPROVED', 'DENIED', 'CANCELLED'] as const)('a %s request is never urgent', (status) => {
    expect(requestUrgency({ status, dueDate: '2026-01-01' })).toBeUndefined();
  });
});
