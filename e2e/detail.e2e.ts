import { expect, listRequests, openInDrawer, pendingRequest, test } from './fixtures';

test.describe('request detail', () => {
  test('a request opens in the drawer from its link; Esc closes it and focus returns to the link', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    const drawer = await openInDrawer(page, request.requestId);
    await expect(page).toHaveURL(new RegExp(`selected=${request.requestId}`));
    await expect(drawer.getByRole('heading', { name: request.resource.name })).toBeVisible();
    await expect(drawer.getByText('Activity')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    expect(page.url()).not.toContain('selected=');
    await expect(page.getByRole('link', { name: request.requestId, exact: true })).toBeFocused();
  });

  test('clicking anywhere on a row opens the drawer', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    await page.goto(`/requests?search=${request.requestId}`);
    await page.getByRole('row').nth(1).getByText(request.requester.name).click();
    await expect(page.getByRole('dialog', { name: `Requests / ${request.requestId}` })).toBeVisible();
  });

  test('a shared link with ?selected= reopens the drawer', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    await page.goto(`/requests?selected=${request.requestId}`);
    await expect(page.getByRole('dialog', { name: `Requests / ${request.requestId}` })).toBeVisible();
  });

  test('drawer → full page → "Back to requests" reopens the drawer on the same filtered view', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    const drawer = await openInDrawer(page, request.requestId);
    await drawer.getByRole('link', { name: 'Open full page' }).click();
    await expect(page).toHaveURL(new RegExp(`/requests/${request.requestId}$`));
    await expect(page.getByRole('heading', { level: 1, name: request.resource.name })).toBeFocused();
    await page.getByRole('link', { name: 'Back to requests' }).click();
    await expect(page).toHaveURL(new RegExp(`search=${request.requestId}.*selected=${request.requestId}`));
    await expect(page.getByRole('dialog', { name: `Requests / ${request.requestId}` })).toBeVisible();
    // Closing it still returns focus to the row.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('link', { name: request.requestId, exact: true })).toBeFocused();
  });

  test('opened directly, "Back to requests" goes to the default queue', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    await page.goto(`/requests/${request.requestId}`);
    await page.getByRole('link', { name: 'Back to requests' }).click();
    await expect(page).toHaveURL(/\/requests$/);
    await expect(page.getByRole('button', { name: 'All pending' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('an SoD-flagged request explains the conflict', async ({ page, api }) => {
    const { items } = await listRequests(api, 'riskFlag=SOD_CONFLICT');
    await page.goto(`/requests/${items[0]!.requestId}`);
    await expect(page.getByRole('heading', { name: 'Risk details' })).toBeVisible();
    await expect(page.getByText(/Conflicts with/)).toBeVisible();
  });

  test('a decided request shows its decision record and no actions', async ({ page, api }) => {
    const { items } = await listRequests(api, 'status=DENIED');
    await page.goto(`/requests/${items[0]!.requestId}`);
    await expect(page.getByRole('heading', { name: 'Decision' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Deny' })).toHaveCount(0);
  });

  test('a cancelled request has no decision actions', async ({ page, api }) => {
    const { items } = await listRequests(api, 'status=CANCELLED');
    await page.goto(`/requests/${items[0]!.requestId}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Cancelled').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);
  });

  test('every request in the dataset renders (missing fields, long text) without errors', async ({ page, api }) => {
    const { items } = await listRequests(api);
    for (const request of items) {
      await page.goto(`/requests/${request.requestId}`);
      await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(request.requestId);
      await expect(page.getByRole('heading', { name: 'Activity' })).toBeVisible();
    }
  });

  test.describe('missing request', () => {
    test.use({ allowHttpErrors: true });

    test('an unknown id says the request does not exist, without a retry', async ({ page }) => {
      await page.goto('/requests/ar-does-not-exist');
      await expect(page.getByText('This request does not exist.')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(0);
    });
  });
});
