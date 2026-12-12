/**
 * Reading and writing URL query strings, and parsing their (untrusted)
 * values safely. Pure functions over URLSearchParams: no React, no router.
 * The app subscribes to the URL through its router and uses these to read
 * and write it.
 */

/** Value of one key: `undefined` when absent, `''` when present but empty. */
export function getParam(params: URLSearchParams, key: string): string | undefined {
  return params.get(key) ?? undefined;
}

/**
 * A copy of `params` with `updates` applied, all other keys kept.
 * `undefined` removes a key; any string (including `''`) sets it.
 */
export function setParams(params: URLSearchParams, updates: Record<string, string | undefined>): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined) next.delete(key);
    else next.set(key, value);
  }
  return next;
}

/** `value` if it is one of `allowed`, else undefined. */
export const oneOf = <T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined =>
  value !== undefined && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;

/** A positive integer written plainly ("3", not "03", "3.5" or "-3"), else undefined. */
export const positiveInt = (value: string | undefined): number | undefined =>
  value !== undefined && /^[1-9]\d*$/.test(value) ? Number(value) : undefined;
