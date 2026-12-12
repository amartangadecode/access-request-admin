import { describe, expect, it, vi } from 'vitest';
import { createAccessRequestsClient } from '../src/access-requests';
import { ApiError, headersMiddleware, unauthorizedMiddleware, type Middleware } from '../src/core';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function setup(respond: (request: Request) => Response | Promise<Response>, middleware?: Middleware[]) {
  const fetch = vi.fn(async (input: Request) => respond(input));
  const client = createAccessRequestsClient({
    baseUrl: 'http://api.test/',
    fetch: fetch as unknown as typeof globalThis.fetch,
    middleware,
  });
  const lastRequest = () => fetch.mock.calls.at(-1)![0];
  return { client, fetch, lastRequest };
}

const page = { items: [], page: 1, pageSize: 25, total: 0 };

describe('request building', () => {
  it('builds the list query string from set params only', async () => {
    const { client, lastRequest } = setup(() => json(200, page));
    await client.listRequests({ status: 'PENDING', search: 'pay roll', page: 2, riskFlag: undefined });
    const url = new URL(lastRequest().url);
    expect(url.origin + url.pathname).toBe('http://api.test/requests');
    expect(Object.fromEntries(url.searchParams)).toEqual({ status: 'PENDING', search: 'pay roll', page: '2' });
  });

  it('encodes path ids', async () => {
    const { client, lastRequest } = setup(() => json(200, {}));
    await client.getRequest('ar/1 x');
    expect(new URL(lastRequest().url).pathname).toBe('/requests/ar%2F1%20x');
  });

  it('posts the decision body as JSON', async () => {
    const { client, lastRequest } = setup(() => json(200, {}));
    await client.decide('ar-1', { decision: 'DENY', justification: 'No', version: 3 });
    const req = lastRequest();
    expect(req.method).toBe('POST');
    expect(new URL(req.url).pathname).toBe('/requests/ar-1/decision');
    expect(await req.json()).toEqual({ decision: 'DENY', justification: 'No', version: 3 });
  });

  it('headersMiddleware adds headers to every request, read at request time', async () => {
    let token = 'one';
    const { client, lastRequest } = setup(
      () => json(200, page),
      [headersMiddleware(() => ({ Authorization: `Bearer ${token}`, 'X-Skip': undefined }))],
    );
    await client.listRequests();
    expect(lastRequest().headers.get('Authorization')).toBe('Bearer one');
    expect(lastRequest().headers.has('X-Skip')).toBe(false);
    token = 'two';
    await client.listRequests();
    expect(lastRequest().headers.get('Authorization')).toBe('Bearer two');
  });

  it('headersMiddleware carries identity on decisions too (X-Actor → decidedBy)', async () => {
    const { client, lastRequest } = setup(() => json(200, {}), [headersMiddleware(() => ({ 'X-Actor': 'M. Smith' }))]);
    await client.bulkDecide({ decision: 'DENY', justification: 'x', items: [{ requestId: 'ar-1', version: 1 }] });
    expect(lastRequest().headers.get('X-Actor')).toBe('M. Smith');
  });

  it('unauthorizedMiddleware reports a 401, and the caller still gets the error', async () => {
    const onUnauthorized = vi.fn();
    const { client } = setup(
      () => json(401, { error: 'UNAUTHORIZED', message: 'Session expired' }),
      [unauthorizedMiddleware(onUnauthorized)],
    );
    await expect(client.listRequests()).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('unauthorizedMiddleware ignores other statuses', async () => {
    const onUnauthorized = vi.fn();
    const { client } = setup(() => json(409, { error: 'STALE_VERSION', message: 'x' }), [unauthorizedMiddleware(onUnauthorized)]);
    await expect(client.decide('ar-1', { decision: 'APPROVE', version: 1 })).rejects.toMatchObject({ code: 'STALE_VERSION' });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('passes the abort signal through', async () => {
    const controller = new AbortController();
    const { client, lastRequest } = setup(() => json(200, page));
    await client.listRequests({}, { signal: controller.signal });
    controller.abort();
    expect(lastRequest().signal.aborted).toBe(true);
  });
});

describe('responses', () => {
  it('resolves with the body on 2xx', async () => {
    const { client } = setup(() => json(200, { ...page, total: 3 }));
    await expect(client.listRequests()).resolves.toEqual({ ...page, total: 3 });
  });

  it.each([
    [400, 'BAD_REQUEST'],
    [404, 'NOT_FOUND'],
    [409, 'STALE_VERSION'],
    [409, 'ALREADY_DECIDED'],
    [422, 'JUSTIFICATION_REQUIRED'],
  ])('maps HTTP %i { error: %s } to that code with the server message', async (status, code) => {
    const { client } = setup(() => json(status, { error: code, message: 'Because reasons' }));
    const error = await client.decide('ar-1', { decision: 'APPROVE', version: 1 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code, status, message: 'Because reasons' });
  });

  it('maps an unknown error code to UNKNOWN, keeping the status', async () => {
    const { client } = setup(() => json(418, { error: 'TEAPOT', message: 'no' }));
    await expect(client.listRequests()).rejects.toMatchObject({ code: 'UNKNOWN', status: 418 });
  });

  it('maps a non-JSON error body (e.g. a proxy HTML page) to UNKNOWN', async () => {
    const { client } = setup(() => new Response('<html>Bad Gateway</html>', { status: 502 }));
    await expect(client.listRequests()).rejects.toMatchObject({ code: 'UNKNOWN', status: 502 });
  });

  it('maps a failed fetch (server down, offline, CORS) to NETWORK with the cause', async () => {
    const cause = new TypeError('Failed to fetch');
    const { client } = setup(() => {
      throw cause;
    });
    const error = await client.listRequests().catch((e: unknown) => e);
    expect(error).toMatchObject({ code: 'NETWORK', status: undefined, cause });
  });

  it('rethrows aborts untouched instead of reporting a failure', async () => {
    const { client } = setup(() => {
      throw new DOMException('The operation was aborted.', 'AbortError');
    });
    const error = await client.listRequests().catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(ApiError);
    expect((error as Error).name).toBe('AbortError');
  });
});
