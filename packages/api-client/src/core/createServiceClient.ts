import createClient, { type Client } from 'openapi-fetch';
import type { Middleware } from './middleware';

export interface ServiceClientOptions {
  /** Service root: same-origin like "/api" behind a proxy, or a full URL. A trailing slash is fine. */
  baseUrl: string;
  /** Injectable fetch (tests, SSR, instrumentation). Defaults to the global. */
  fetch?: typeof globalThis.fetch;
  /** Applied to every request, in order: identity, session handling, … (see middleware.ts). */
  middleware?: Middleware[];
}

/** A typed HTTP client for one service, from that service's generated `paths`. */
export function createServiceClient<Paths extends {}>({ baseUrl, fetch, middleware = [] }: ServiceClientOptions): Client<Paths> {
  const client = createClient<Paths>({
    baseUrl: baseUrl.replace(/\/+$/, ''),
    // Resolve the global lazily so tests can stub it after the client is created.
    fetch: fetch ?? ((input) => globalThis.fetch(input)),
  });
  client.use(...middleware);
  return client;
}
