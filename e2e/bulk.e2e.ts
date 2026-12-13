import { expect, listRequests, test } from './fixtures';

const bar = (page: import('@playwright/test').Page) => page.getByRole('region', { name: 'Bulk actions' });

test.describe('bulk decisions', () => {
  test('selecting rows shows the bar; only pending rows can be selected', async ({ page }) => {
    await page.goto('/requests?status=');
    const decided = page
      .getByRole('row')
      .filter({ hasText: /Approved|Denied|Cancelled/ })
      .first();
    await expect(decided.getByRole('checkbox')).toBeDisabled();
    const pending = page.getByRole('row').filter({ hasText: 'Pending' });
    await pending.nth(0).getByRole('checkbox').check();
    await pending.nth(1).getByRole('checkbox').check();
    await expect(bar(page).getByRole('status')).toHaveText('2 selected');
  });

  test('changing the view clears the selection, so nothing off-screen is acted on', async ({ page }) => {
    await page.goto('/requests');
    await page.getByRole('row').nth(1).getByRole('checkbox').check();
    await expect(bar(page)).toBeVisible();
    await page.getByRole('combobox', { name: 'Type' }).selectOption('REVOKE');
    await expect(bar(page)).toBeHidden();
  });

  test('deny needs one justification for the batch, blocked before any request', async ({ page }) => {
    const posts: string[] = [];
    page.on('request', (r) => r.method() === 'POST' && posts.push(r.url()));
    await page.goto('/requests');
    await page.getByRole('row').nth(1).getByRole('checkbox').check();
    await bar(page).getByRole('button', { name: 'Deny' }).click();
    const dialog = page.getByRole('dialog', { name: 'Deny 1 request' });
    await expect(dialog.getByRole('textbox')).toBeFocused();
    await dialog.getByRole('button', { name: 'Deny 1' }).click();
    await expect(dialog.getByText('A justification is required to deny requests.')).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  test('partial success: per-item results with reasons, when another admin decided one first', async ({ page, api }) => {
    await page.goto('/requests');
    const rows = page.getByRole('row');
    await rows.nth(1).getByRole('checkbox').check();
    await rows.nth(2).getByRole('checkbox').check();
    const firstId = (await rows.nth(1).getByRole('link').textContent())!.trim();

    // Another administrator decides the first one while it's selected here.
    const { items } = await listRequests(api, `search=${firstId}`);
    await api.post(`/requests/${firstId}/decision`, {
      data: { decision: 'DENY', justification: 'Other admin', version: items[0]!.version },
    });

    await bar(page).getByRole('button', { name: 'Deny' }).click();
    const dialog = page.getByRole('dialog', { name: 'Deny 2 requests' });
    await dialog.getByRole('textbox').fill('Quarterly cleanup');
    await dialog.getByRole('button', { name: 'Deny 2' }).click();
    const results = page.getByRole('dialog', { name: 'Deny: results' });
    await expect(results.getByRole('status')).toHaveText('1 of 2 denied.');
    await expect(results.getByText(firstId)).toBeVisible();
    await expect(results.getByText(/Already decided/)).toBeVisible();
    await results.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.getByRole('link', { name: firstId, exact: true })).toHaveCount(0);
  });

  test('another window decides the same rows: the open dialog keeps them, and results say who was first', async ({ page, api }) => {
    await page.goto('/requests');
    const rows = page.getByRole('row');
    await rows.nth(1).getByRole('checkbox').check();
    const id = (await rows.nth(1).getByRole('link').textContent())!.trim();
    await bar(page).getByRole('button', { name: 'Approve' }).click();
    const dialog = page.getByRole('dialog', { name: 'Approve 1 request' });

    // Meanwhile, another administrator approves it; this window then regains focus.
    const { items } = await listRequests(api, `search=${id}`);
    await api.post(`/requests/${id}/decision`, {
      data: { decision: 'APPROVE', justification: 'Other window', version: items[0]!.version },
    });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    // Nothing changed under the open dialog.
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('listitem').filter({ hasText: id })).toBeVisible();
    await dialog.getByRole('textbox').fill('Quarterly cleanup');
    await dialog.getByRole('button', { name: 'Approve 1' }).click();
    const results = page.getByRole('dialog', { name: 'Approve: results' });
    await expect(results.getByRole('status')).toHaveText('0 of 1 approved.');
    await expect(results.getByText(/Already decided/)).toBeVisible();
  });

  test.describe('when the network fails', () => {
    test.use({ allowHttpErrors: true });

    test('nothing is saved, rows stay Pending and the draft is kept', async ({ page }) => {
      await page.route('**/requests/bulk-decision', (route) => route.abort('connectionrefused'));
      await page.goto('/requests');
      const row = page.getByRole('row').nth(1);
      await row.getByRole('checkbox').check();
      await bar(page).getByRole('button', { name: 'Deny' }).click();
      const dialog = page.getByRole('dialog', { name: 'Deny 1 request' });
      await dialog.getByRole('textbox').fill('Draft');
      await dialog.getByRole('button', { name: 'Deny 1' }).click();
      await expect(dialog.getByRole('alert')).toContainText('Nothing was saved');
      await expect(dialog.getByRole('textbox')).toHaveValue('Draft');
      await expect(dialog.getByRole('button', { name: 'Try again' })).toBeEnabled();
      await expect(row.getByText('Pending')).toBeVisible();
    });
  });
});
