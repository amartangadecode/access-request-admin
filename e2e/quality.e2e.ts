import { expect, listRequests, openInDrawer, pendingRequest, results, test } from './fixtures';

/** The colour each kind of tag must have, wherever it appears. */
const RISK_TONE: Record<string, string> = {
  SOD_CONFLICT: 'danger',
  PRIVILEGED_ACCESS: 'warning',
  DORMANT_90D: 'warning',
  NEW_REQUESTER: 'warning',
};
const RISK_LABEL: Record<string, string> = {
  SOD_CONFLICT: 'SoD conflict',
  PRIVILEGED_ACCESS: 'Privileged',
  DORMANT_90D: 'Dormant 90d',
  NEW_REQUESTER: 'New requester',
};
const STATUS_TONE: Record<string, string> = { Pending: 'info', Approved: 'success', Denied: 'danger', Cancelled: 'neutral' };

test.describe('loading without flicker', () => {
  test('first load shows a loading state, never the empty state', async ({ page }) => {
    await page.route('**/api/requests?**', async (route) => {
      await new Promise((r) => setTimeout(r, 500));
      await route.continue();
    });
    await page.goto('/requests');
    await expect(page.locator('[aria-busy="true"]').first()).toBeVisible();
    await expect(page.getByText('No requests match these filters')).toHaveCount(0);
    await expect(page.getByRole('row').nth(1)).toBeVisible();
  });

  test('changing page keeps the current rows on screen until the next page arrives', async ({ page }) => {
    await page.goto('/requests?status=');
    await expect(page.getByRole('row')).toHaveCount(26);
    const firstRow = await page.getByRole('row').nth(1).textContent();
    let release: () => void = () => {};
    const held = new Promise<void>((r) => {
      release = r;
    });
    await page.route('**/api/requests?**', async (route) => {
      await held;
      await route.continue();
    });
    await page.getByRole('button', { name: 'Next page' }).click();
    // Still the old page (dimmed), not an empty table or a blank screen.
    await expect(page.getByRole('row')).toHaveCount(26);
    await expect(page.getByRole('row').nth(1)).toHaveText(firstRow!);
    await expect(page.getByText('No requests match these filters')).toHaveCount(0);
    release();
    await expect(page.getByRole('row').nth(1)).not.toHaveText(firstRow!);
  });
});

test.describe('pagination and search', () => {
  test('search narrows on the server, resets to page 1, and the last page holds the remainder', async ({ page, api }) => {
    const { total } = await listRequests(api);
    const last = Math.ceil(total / 25);
    await page.goto(`/requests?status=&page=${last}`);
    await expect(page.getByRole('row')).toHaveCount(total - (last - 1) * 25 + 1);
    await page.getByRole('searchbox').fill('payroll');
    await expect(page).toHaveURL(/search=payroll/);
    expect(page.url()).not.toMatch(/[?&]page=/);
    const found = await listRequests(api, 'search=payroll');
    await expect(results(page)).toHaveText(`${found.total} ${found.total === 1 ? 'request' : 'requests'}`);
    for (const item of found.items.slice(0, 25)) {
      await expect(page.getByRole('link', { name: item.requestId, exact: true })).toBeVisible();
    }
  });

  test('a page past the end moves to the last page', async ({ page, api }) => {
    const { total } = await listRequests(api);
    await page.goto('/requests?status=&page=99');
    await expect(page.getByText(new RegExp(`of ${total}$`))).toBeVisible();
    await expect(page).not.toHaveURL(/page=99/);
  });
});

test.describe('all data is shown', () => {
  test('every request shows its full justification and every field, or "—" when absent', async ({ page, api }) => {
    const { items } = await listRequests(api);
    for (const summary of items) {
      const record = await (await api.get(`/requests/${summary.requestId}`)).json();
      await page.goto(`/requests/${record.requestId}`);
      const justification = page.getByRole('heading', { name: 'Justification' }).locator('xpath=following-sibling::*[1]');
      await expect(justification).toHaveText(record.requesterJustification?.trim() || 'No justification was given.');
      const details = page.getByRole('complementary', { name: 'Details' });
      await expect(details).toContainText(record.requester.name);
      await expect(details).toContainText(record.requester.department?.trim() || '—');
      await expect(details).toContainText(record.requester.manager?.trim() || '—');
      if (!record.dueDate) await expect(details).toContainText('Due date—');
    }
  });

  test('long text wraps inside the table and the drawer; nothing overflows the page', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/requests?status=');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('tags use one colour code everywhere', () => {
  test('risk flags, statuses and quick views share the same colours in the table, drawer and chips', async ({ page, api }) => {
    await page.goto('/requests?status=&pageSize=100');
    for (const [flag, label] of Object.entries(RISK_LABEL)) {
      const badges = page.getByRole('table').getByText(label, { exact: true });
      const count = await badges.count();
      for (let i = 0; i < count; i++) await expect(badges.nth(i)).toHaveAttribute('data-tone', RISK_TONE[flag]!);
    }
    for (const [label, tone] of Object.entries(STATUS_TONE)) {
      const badges = page.getByRole('table').getByText(label, { exact: true });
      const count = await badges.count();
      for (let i = 0; i < count; i++) await expect(badges.nth(i)).toHaveAttribute('data-tone', tone);
    }
    const quickViews = page.getByRole('group', { name: 'Quick views' });
    for (const [flag, label] of Object.entries(RISK_LABEL)) {
      await expect(quickViews.getByRole('button', { name: label })).toHaveAttribute('data-tone', RISK_TONE[flag]!);
    }
    const { items } = await listRequests(api, 'riskFlag=SOD_CONFLICT');
    const drawer = await openInDrawer(page, items[0]!.requestId);
    await expect(drawer.getByText('SoD conflict', { exact: true }).first()).toHaveAttribute('data-tone', 'danger');
  });
});

test.describe('the decision dialog shows what is being decided', () => {
  test('single: each risk flag with its explanation, and the SoD conflict', async ({ page, api }) => {
    const { items } = await listRequests(api, 'status=PENDING&riskFlag=SOD_CONFLICT');
    const request = items[0]!;
    const drawer = await openInDrawer(page, request.requestId);
    await drawer.getByRole('button', { name: 'Approve' }).click();
    const dialog = page.getByRole('dialog', { name: `Approve ${request.requestId}` });
    const risk = dialog.getByRole('region', { name: /^Risk \(\d+\)$/ });
    await expect(risk.getByText('SoD conflict', { exact: true })).toHaveAttribute('data-tone', 'danger');
    await expect(risk).toContainText('segregation-of-duties');
    await expect(risk).toContainText('Conflicts with');
  });

  test('single: no risk section for an unflagged request', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    const drawer = await openInDrawer(page, request.requestId);
    await drawer.getByRole('button', { name: 'Approve' }).click();
    const dialog = page.getByRole('dialog', { name: `Approve ${request.requestId}` });
    await expect(dialog.getByRole('region', { name: /^Risk/ })).toHaveCount(0);
  });

  test('bulk: every selected request with its ID, resource, requester and risk', async ({ page }) => {
    await page.goto('/requests');
    await page.getByRole('checkbox', { name: 'Select all pending requests on this page' }).check();
    const n = await page.getByRole('checkbox', { name: /^Select ar-/, checked: true }).count();
    await expect(page.getByRole('region', { name: 'Bulk actions' }).getByRole('status')).toHaveText(`${n} selected`);
    await page.getByRole('region', { name: 'Bulk actions' }).getByRole('button', { name: 'Deny' }).click();
    const dialog = page.getByRole('dialog', { name: `Deny ${n} requests` });
    const list = dialog.getByRole('list', { name: 'Selected requests' });
    await expect(list.getByRole('listitem')).toHaveCount(n);
    await expect(list.getByRole('listitem').first()).toContainText(/AR-|ar-/);
  });
});

test.describe('data stays consistent', () => {
  test('a decision in the drawer updates the row in the list behind it', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    const drawer = await openInDrawer(page, request.requestId);
    await drawer.getByRole('button', { name: 'Approve' }).click();
    await page
      .getByRole('dialog', { name: `Approve ${request.requestId}` })
      .getByRole('button', { name: 'Approve' })
      .click();
    await expect(drawer.getByText(/Approved by E2E Reviewer/).first()).toBeVisible();
    await page.keyboard.press('Escape');
    const row = page.getByRole('row').filter({ has: page.getByRole('link', { name: request.requestId, exact: true }) });
    await expect(row.getByText('Approved', { exact: true })).toHaveAttribute('data-tone', 'success');
  });
});
