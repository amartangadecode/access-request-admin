import type { Middleware } from 'openapi-fetch';

/*
 * Cross-cutting behaviour for every call to a service, in one place instead
 * of in each call: who is calling, and what happens when the session is gone.
 * Each middleware runs in the browser before the request is sent (onRequest)
 * or after the response arrives (onResponse).
 */

export type { Middleware };

/**
 * Adds headers to every request, read at request time, so a changed user or a
 * refreshed token applies from the next call. Undefined values are skipped.
 * This is where an `Authorization` header from the session would go.
 */
export function headersMiddleware(getHeaders: () => Record<string, string | undefined>): Middleware {
  return {
    onRequest({ request }) {
      for (const [name, value] of Object.entries(getHeaders())) {
        if (value !== undefined) request.headers.set(name, value);
      }
      return request;
    },
  };
}

/**
 * Calls `onUnauthorized` when a service answers 401 (no session, or it
 * expired), e.g. to send the user to sign in. The caller still receives the
 * error, so nothing waits forever.
 */
export function unauthorizedMiddleware(onUnauthorized: (response: Response) => void): Middleware {
  return {
    onResponse({ response }) {
      if (response.status === 401) onUnauthorized(response);
      return response;
    },
  };
}
