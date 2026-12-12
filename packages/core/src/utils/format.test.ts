import { describe, expect, it } from 'vitest';
import { EMPTY, formatDate, formatDateTime, humanize, orEmpty } from './format';

describe('orEmpty', () => {
  it.each([
    [undefined, EMPTY],
    [null, EMPTY],
    ['', EMPTY],
    ['   ', EMPTY],
    ['  Finance ', 'Finance'],
  ])('%j → %j', (value, expected) => {
    expect(orEmpty(value)).toBe(expected);
  });
});

describe('humanize', () => {
  it.each([
    ['SOD_CONFLICT', 'Sod conflict'],
    ['BRAND_NEW_FLAG', 'Brand new flag'],
    ['DECIDED', 'Decided'],
    ['__ODD__CODE_', 'Odd code'],
  ])('%s → %s', (code, expected) => {
    expect(humanize(code)).toBe(expected);
  });
});

describe('formatDate', () => {
  it('formats a calendar date without shifting it across time zones', () => {
    expect(formatDate('2026-09-15', 'en-US')).toBe('Sep 15, 2026');
    // Two-digit day: every date has the same shape.
    expect(formatDate('2026-10-01', 'en-US')).toBe('Oct 01, 2026');
  });

  it('shows EMPTY for a missing date and the raw value for a malformed one', () => {
    expect(formatDate(undefined)).toBe(EMPTY);
    expect(formatDate('soon')).toBe('soon');
  });
});

describe('formatDateTime', () => {
  it('formats a valid timestamp with date and time', () => {
    expect(formatDateTime('2026-09-15T09:12:00Z', 'en-US')).toMatch(/Sep 15, 2026/);
  });

  it('shows EMPTY for a missing value and the raw value for an invalid one', () => {
    expect(formatDateTime(undefined)).toBe(EMPTY);
    expect(formatDateTime('not a date')).toBe('not a date');
  });
});
