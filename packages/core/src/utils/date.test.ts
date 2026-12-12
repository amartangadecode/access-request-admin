import { describe, expect, it } from 'vitest';
import { daysUntil, dueUrgency } from './date';

const now = new Date(2026, 8, 20, 15, 30); // 20 Sep 2026, local afternoon

describe('daysUntil', () => {
  it('counts whole calendar days; undefined for a malformed date', () => {
    expect(daysUntil('2026-09-20', now)).toBe(0);
    expect(daysUntil('2026-09-23', now)).toBe(3);
    expect(daysUntil('2026-09-19', now)).toBe(-1);
    expect(daysUntil('soon', now)).toBeUndefined();
  });

  it('counts calendar days, not 24-hour periods', () => {
    expect(daysUntil('2026-09-20', new Date(2026, 8, 20, 23, 59))).toBe(0);
    expect(daysUntil('2026-09-20', new Date(2026, 8, 21, 0, 1))).toBe(-1);
  });
});

describe('dueUrgency', () => {
  it.each([
    ['2026-09-19', 'overdue'],
    ['2026-01-01', 'overdue'],
    ['2026-09-20', 'dueSoon'],
    ['2026-09-22', 'dueSoon'],
    ['2026-09-23', undefined],
  ])('due %s → %s', (dueDate, expected) => {
    expect(dueUrgency(dueDate, now)).toBe(expected);
  });

  it('a missing or malformed date has no urgency', () => {
    expect(dueUrgency(undefined, now)).toBeUndefined();
    expect(dueUrgency('soon', now)).toBeUndefined();
  });

  it('the "due soon" window is configurable', () => {
    expect(dueUrgency('2026-09-23', now, 3)).toBe('dueSoon');
  });
});
