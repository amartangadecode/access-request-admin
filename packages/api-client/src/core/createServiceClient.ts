import createClient, { type Client } from 'openapi-fetch';

export interface ServiceClientOptions {
  /** Service root, e.g. import.meta.env.VITE_API_URL. A trailing slash is fine. */
  baseUrl: string;
  /** Injectable fetch (tests, SSR, instrumentation). Defaults to the global. */
  fetch?: typeof globalThis.fetch;
  /**
   * Headers added to every request, read at request time. Where an auth token
   * or tenant header would go once auth exists.
   */
  headers?: () => Record<string, string | undefined>;
}

/** A typed HTTP client for one service, from that service's generated `paths`. */
export function createServiceClient<Paths extends {}>(options: ServiceClientOptions): Client<Paths> {
  const client = createClient<Paths>({
    baseUrl: options.baseUrl.replace(/\/+$/, ''),
    // Resolve the global lazily so tests can stub it after the client is created.
    fetch: options.fetch ?? ((input) => globalThis.fetch(input)),
  });
  const { headers } = options;
  if (headers) {
    client.use({
      onRequest({ request }) {
        for (const [name, value] of Object.entries(headers())) {
          if (value !== undefined) request.headers.set(name, value);
        }
        return request;
      },
    });
  }
  return client;
}
