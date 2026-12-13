import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';

export const API_URL = 'http://localhost:4100';

interface Fixtures {
  /**
   * Allow Chrome's own "Failed to load resource" console message, which it
   * logs for any HTTP error or aborted request. Only for tests that cause one
   * on purpose (404, 409, 422, network down); everything else must be silent.
   */
  allowHttpErrors: boolean;
  /** Direct API access, to set up data (e.g. another administrator's decision). */
  api: APIRequestContext;
  // biome-ignore lint/suspicious/noConfusingVoidType: Playwright's type for an automatic fixture that provides no value.
  consoleGuard: void;
}

export const test = base.extend<Fixtures>({
  allowHttpErrors: [false, { option: true }],
  api: async ({ playwright }, use) => {
    const api = await playwright.request.newContext({ baseURL: API_URL });
    await use(api);
    await api.dispose();
  },
  consoleGuard: [
    async ({ page, allowHttpErrors }, use) => {
      const errors: string[] = [];
      // Errors, warnings and stray logs all fail the test: the console must stay clean.
      page.on('console', (message) => {
        if (!['error', 'warning', 'log'].includes(message.type())) return;
        if (allowHttpErrors && message.text().startsWith('Failed to load resource')) return;
        errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      await use();
      expect(errors, 'console messages').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

interface ApiRequest {
  requestId: string;
  status: string;
  version: number;
  riskFlags?: string[];
  requester: { name: string };
  resource: { name: string };
}

/** Requests matching a query, straight from the API. */
export async function listRequests(api: APIRequestContext, query = ''): Promise<{ items: ApiRequest[]; total: number }> {
  const response = await api.get(`/requests?pageSize=100&${query}`);
  return response.json();
}

/** A pending request that is (or isn't) risk-flagged and hasn't been decided by an earlier test. */
export async function pendingRequest(api: APIRequestContext, { flagged }: { flagged: boolean }): Promise<ApiRequest> {
  const { items } = await listRequests(api, 'status=PENDING');
  const match = items.find((r) => (r.riskFlags?.length ?? 0) > 0 === flagged);
  if (!match) throw new Error(`No pending ${flagged ? 'flagged' : 'unflagged'} request left in the dataset.`);
  return match;
}

/** Opens the queue filtered to one request and opens it in the drawer. */
export async function openInDrawer(page: Page, requestId: string) {
  await page.goto(`/requests?status=&search=${requestId}`);
  await page.getByRole('link', { name: requestId, exact: true }).click();
  return page.getByRole('dialog', { name: `Requests / ${requestId}` });
}

/** The results count ("12 requests"), as announced to screen readers. */
export const results = (page: Page) => page.getByRole('status').filter({ hasText: /^\d+ requests?$/ });
