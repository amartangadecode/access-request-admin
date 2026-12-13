import { expect, listRequests, results, test } from './fixtures';

test.describe('queue', () => {
  test('opens on the triage default: pending, most urgent first, 25 per page, clean URL', async ({ page, api }) => {
    const { total } = await listRequests(api, 'status=PENDING');
    await page.goto('/requests');
    await expect(page.getByRole('heading', { level: 1, name: 'Access requests' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'All pending' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('combobox', { name: 'Status' })).toHaveValue('PENDING');
    await expect(results(page)).toHaveText(`${total} requests`);
    await expect(page.getByRole('columnheader', { name: 'Due' })).toHaveAttribute('aria-sort', 'ascending');
    await expect(page.getByRole('row')).toHaveCount(Math.min(total, 25) + 1);
    expect(new URL(page.url()).search).toBe('');
  });

  test('search filters on the server, is kept in the URL and survives a refresh', async ({ page, api }) => {
    const { total } = await listRequests(api, 'status=PENDING&search=payment');
    await page.goto('/requests');
    await page.getByRole('searchbox').fill('payment');
    await expect(page).toHaveURL(/search=payment/);
    await expect(results(page)).toHaveText(`${total} ${total === 1 ? 'request' : 'requests'}`);
    await page.reload();
    await expect(page.getByRole('searchbox')).toHaveValue('payment');
    await expect(results(page)).toHaveText(`${total} ${total === 1 ? 'request' : 'requests'}`);
  });

  test('search ignores accents: "Tomas" finds "Tomás Rivera"', async ({ page }) => {
    await page.goto('/requests?status=');
    await page.getByRole('searchbox').fill('Tomas');
    await expect(page.getByRole('row').filter({ hasText: 'Tomás Rivera' }).first()).toBeVisible();
  });

  test('status, type and risk filters combine; any filter change goes back to page 1', async ({ page, api }) => {
    await page.goto('/requests?status=&page=2');
    await page.getByRole('combobox', { name: 'Type' }).selectOption('GRANT');
    await expect(page).toHaveURL(/type=GRANT/);
    expect(page.url()).not.toContain('page=2');
    await page.getByRole('combobox', { name: 'Risk' }).selectOption('PRIVILEGED_ACCESS');
    const { total } = await listRequests(api, 'type=GRANT&riskFlag=PRIVILEGED_ACCESS');
    await expect(results(page)).toHaveText(`${total} ${total === 1 ? 'request' : 'requests'}`);
  });

  test('sorting by a column is server-side and in the URL', async ({ page, api }) => {
    await page.goto('/requests?status=');
    await page.getByRole('columnheader', { name: 'Requester' }).getByRole('button').click();
    await expect(page).toHaveURL(/sortBy=requester/);
    await expect(page.getByRole('columnheader', { name: 'Requester' })).toHaveAttribute('aria-sort', 'ascending');
    const { items } = await listRequests(api, 'sortBy=requester&sortDir=asc');
    await expect(page.getByRole('row').nth(1)).toContainText(items[0]!.requester.name);
  });

  test('pagination is honoured; changing the page size starts again at page 1', async ({ page, api }) => {
    const { total } = await listRequests(api);
    await page.goto('/requests?status=');
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(`26–${Math.min(total, 50)} of ${total}`)).toBeVisible();
    await page.getByRole('combobox', { name: 'Rows per page' }).selectOption('10');
    await expect(page).toHaveURL(/pageSize=10/);
    expect(page.url()).not.toMatch(/[?&]page=/);
    await expect(page.getByRole('row')).toHaveCount(Math.min(total, 10) + 1);
  });

  test('a quick view applies its filters and becomes the active view', async ({ page }) => {
    await page.goto('/requests');
    await page.getByRole('button', { name: 'SoD conflict' }).click();
    await expect(page).toHaveURL(/riskFlag=SOD_CONFLICT/);
    await expect(page.getByRole('combobox', { name: 'Risk' })).toHaveValue('SOD_CONFLICT');
    await expect(page.getByRole('button', { name: 'SoD conflict' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'All pending' })).toHaveAttribute('aria-pressed', 'false');
  });

  test('empty state when nothing matches, and Clear filters brings the queue back', async ({ page }) => {
    await page.goto('/requests?search=no-such-request-anywhere');
    await expect(page.getByText('No requests match these filters')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).first().click();
    await expect(page.getByRole('row').nth(1)).toBeVisible();
  });

  test('Back and Forward move between views', async ({ page }) => {
    await page.goto('/requests');
    await page.getByRole('combobox', { name: 'Type' }).selectOption('REVOKE');
    await expect(page).toHaveURL(/type=REVOKE/);
    await page.goBack();
    await expect(page.getByRole('combobox', { name: 'Type' })).toHaveValue('');
    await page.goForward();
    await expect(page.getByRole('combobox', { name: 'Type' })).toHaveValue('REVOKE');
  });

  test.describe('when the API is unreachable', () => {
    test.use({ allowHttpErrors: true });

    test('shows an error with Retry, and recovers when the API is back', async ({ page }) => {
      await page.route('**/api/requests?**', (route) => route.abort('connectionrefused'));
      await page.goto('/requests');
      await expect(page.getByText('Requests could not be loaded')).toBeVisible();
      await page.unroute('**/api/requests?**');
      await page.getByRole('button', { name: 'Retry' }).click();
      await expect(page.getByRole('row').nth(1)).toBeVisible();
    });
  });
});
