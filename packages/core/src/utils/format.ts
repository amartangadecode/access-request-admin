/**
 * Display formatting for any screen: dates, empty values and machine codes.
 * Locale defaults to the viewer's; pass one to override.
 */

/** Shown for any absent value, so a gap never looks like a bug. */
export const EMPTY = '—';

/** Trimmed text, or EMPTY when absent or blank (also for data's own "—" placeholders). */
export const orEmpty = (value: string | null | undefined): string => value?.trim() || EMPTY;

/** "SOME_MACHINE_CODE" → "Some machine code": unknown codes are shown readably, never dropped. */
export const humanize = (code: string): string =>
  code
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .join(' ')
    .replace(/^./, (c) => c.toUpperCase());

/** A calendar date (YYYY-MM-DD), formatted without shifting across time zones. */
export function formatDate(value: string | undefined, locale?: string): string {
  if (!value) return EMPTY;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return value;
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(y, m - 1, d));
}

/** A timestamp in the viewer's time zone. */
export function formatDateTime(value: string | undefined, locale?: string): string {
  if (!value) return EMPTY;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
