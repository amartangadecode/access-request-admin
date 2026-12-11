/**
 * Every failure a service client can report, typed by the service's own error
 * codes plus two transport-level ones:
 * - NETWORK: no response (offline, DNS, CORS, server down)
 * - UNKNOWN: a response we can't classify (unexpected status or body)
 *
 * Callers branch on `code`, never on HTTP status.
 */
export class ApiError<Code extends string = string> extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly code: Code | 'NETWORK' | 'UNKNOWN',
    message: string,
    /** HTTP status, when there was a response. */
    readonly status?: number,
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;

/** Aborts are not failures: they mean the caller stopped caring. Rethrown untouched. */
export const isAbortError = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'AbortError';
