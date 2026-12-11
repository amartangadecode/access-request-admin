import { describe, expect, it } from 'vitest';
import { dueUrgency } from './dueUrgency';

const now = new Date(2026, 8, 20, 15, 30); // 20 Sep 2026, local afternoon

describe('dueUrgency', () => {
  it.each([
    ['2026-09-19', 'overdue'],
    ['2026-01-01', 'overdue'],
    ['2026-09-20', 'dueSoon'],
    ['2026-09-22', 'dueSoon'],
    ['2026-09-23', undefined],
  ])('pending, due %s → %s', (dueDate, expected) => {
    expect(dueUrgency({ status: 'PENDING', dueDate }, now)).toBe(expected);
  });

  it.each(['APPROVED', 'DENIED', 'CANCELLED'] as const)('a %s request is never urgent', (status) => {
    expect(dueUrgency({ status, dueDate: '2026-01-01' }, now)).toBeUndefined();
  });

  it('a missing or malformed due date has no urgency', () => {
    expect(dueUrgency({ status: 'PENDING' }, now)).toBeUndefined();
    expect(dueUrgency({ status: 'PENDING', dueDate: 'soon' }, now)).toBeUndefined();
  });

  it('counts calendar days, not 24-hour periods', () => {
    const lateNight = new Date(2026, 8, 20, 23, 59);
    expect(dueUrgency({ status: 'PENDING', dueDate: '2026-09-20' }, lateNight)).toBe('dueSoon');
    const justAfterMidnight = new Date(2026, 8, 21, 0, 1);
    expect(dueUrgency({ status: 'PENDING', dueDate: '2026-09-20' }, justAfterMidnight)).toBe('overdue');
  });
});
