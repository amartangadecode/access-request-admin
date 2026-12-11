/**
 * The real clock, unless the page was opened with ?now=YYYY-MM-DD (or any ISO
 * date), which pins "now" for demos and screenshots. The provided dataset's
 * due dates are all in the past, so against the real clock every pending
 * request is overdue.
 */
export function createClock(search: string): () => Date {
  const raw = new URLSearchParams(search).get('now');
  const pinned = raw ? new Date(raw) : undefined;
  if (pinned && !Number.isNaN(pinned.getTime())) return () => pinned;
  return () => new Date();
}
