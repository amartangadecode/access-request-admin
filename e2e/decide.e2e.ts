import { expect, openInDrawer, pendingRequest, test } from './fixtures';

const decisionPosts = (page: import('@playwright/test').Page) => {
  const posts: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/decision')) posts.push(r.url());
  });
  return posts;
};

test.describe('single decision', () => {
  test('deny without a justification is blocked inline, before any request', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    const posts = decisionPosts(page);
    const drawer = await openInDrawer(page, request.requestId);
    await drawer.getByRole('button', { name: 'Deny' }).click();
    const dialog = page.getByRole('dialog', { name: `Deny ${request.requestId}` });
    await expect(dialog.getByRole('textbox')).toBeFocused();
    await dialog.getByRole('button', { name: 'Deny' }).click();
    await expect(dialog.getByText('A justification is required to deny a request.')).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  test('deny with a justification: the drawer shows the outcome and screen readers hear it', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    const drawer = await openInDrawer(page, request.requestId);
    await drawer.getByRole('button', { name: 'Deny' }).click();
    const dialog = page.getByRole('dialog', { name: `Deny ${request.requestId}` });
    await dialog.getByRole('textbox').fill('No business need.');
    await dialog.getByRole('button', { name: 'Deny' }).click();
    await expect(dialog).toBeHidden();
    await expect(drawer.getByText(/Denied by E2E Reviewer/).first()).toBeVisible();
    await expect(drawer.getByRole('status').filter({ hasText: 'denied' })).toHaveText(`${request.requestId} denied.`);
    await expect(drawer.getByText('No business need.')).toBeVisible();
  });

  test('approving an unflagged request needs no justification', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    const drawer = await openInDrawer(page, request.requestId);
    await drawer.getByRole('button', { name: 'Approve' }).click();
    const dialog = page.getByRole('dialog', { name: `Approve ${request.requestId}` });
    await expect(dialog.getByText('Justification (optional)')).toBeVisible();
    await dialog.getByRole('button', { name: 'Approve' }).click();
    await expect(drawer.getByText(/Approved by E2E Reviewer/).first()).toBeVisible();
  });

  test('approving a risk-flagged request requires a justification', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: true });
    const posts = decisionPosts(page);
    const drawer = await openInDrawer(page, request.requestId);
    await drawer.getByRole('button', { name: 'Approve' }).click();
    const dialog = page.getByRole('dialog', { name: `Approve ${request.requestId}` });
    await expect(dialog.getByText('Justification (required)')).toBeVisible();
    await dialog.getByRole('button', { name: 'Approve' }).click();
    await expect(dialog.getByText(/required to approve a risk-flagged request/)).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  test('while the decision is being sent: the whole dialog is busy and cannot be used or closed', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(`**/requests/${request.requestId}/decision`, async (route) => {
      await held;
      await route.continue();
    });
    const drawer = await openInDrawer(page, request.requestId);
    await drawer.getByRole('button', { name: 'Approve' }).click();
    const dialog = page.getByRole('dialog', { name: `Approve ${request.requestId}` });
    await dialog.getByRole('button', { name: 'Approve' }).click();

    await expect(dialog).toHaveAttribute('aria-busy', 'true');
    await expect(dialog.getByRole('button', { name: 'Approve' })).toBeDisabled();
    await page.screenshot({
      path: '/private/tmp/claude-501/-Users-amartangade-Documents-Ping/6fe65459-c1a0-4aea-abb2-328700cb7077/scratchpad/loading.png',
    });
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Close dialog' })).toBeDisabled();
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 5); // the backdrop
    await dialog.getByRole('textbox').click({ force: true }); // inside: the cover takes the click
    await expect(dialog.getByRole('textbox')).not.toBeFocused();
    await expect(dialog).toBeVisible();

    release();
    await expect(dialog).toBeHidden();
    await expect(drawer.getByText(/Approved by E2E Reviewer/).first()).toBeVisible();
  });

  test('Esc closes the decision dialog and focus returns to the button that opened it', async ({ page, api }) => {
    const request = await pendingRequest(api, { flagged: false });
    const drawer = await openInDrawer(page, request.requestId);
    await drawer.getByRole('button', { name: 'Approve' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: `Approve ${request.requestId}` })).toBeHidden();
    await expect(drawer.getByRole('button', { name: 'Approve' })).toBeFocused();
  });

  test.describe('server errors', () => {
    test.use({ allowHttpErrors: true });

    test('two administrators: the second sees who decided first, and the record refreshes', async ({ browser, page, api }) => {
      const request = await pendingRequest(api, { flagged: false });
      const other = await (await browser.newContext()).newPage();
      const mine = await openInDrawer(page, request.requestId);
      const theirs = await openInDrawer(other, request.requestId);

      await theirs.getByRole('button', { name: 'Approve' }).click();
      await other
        .getByRole('dialog', { name: `Approve ${request.requestId}` })
        .getByRole('button', { name: 'Approve' })
        .click();
      await expect(theirs.getByText(/Approved by/).first()).toBeVisible();

      await mine.getByRole('button', { name: 'Deny' }).click();
      const dialog = page.getByRole('dialog', { name: `Deny ${request.requestId}` });
      await dialog.getByRole('textbox').fill('Too late');
      await dialog.getByRole('button', { name: 'Deny' }).click();
      await expect(dialog.getByRole('alert')).toContainText('already approved this request');
      await expect(dialog.getByRole('textbox')).toHaveAttribute('readonly', '');
      await expect(dialog.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
      await dialog.getByRole('button', { name: 'Close', exact: true }).click();
      await expect(mine.getByText(/Approved by E2E Reviewer/).first()).toBeVisible();
      await expect(mine.getByRole('button', { name: 'Deny' })).toHaveCount(0);
      await other.context().close();
    });

    test('409 STALE_VERSION: the change is explained and the draft is kept for a re-submit', async ({ page, api }) => {
      const request = await pendingRequest(api, { flagged: false });
      let first = true;
      await page.route(`**/requests/${request.requestId}/decision`, async (route) => {
        if (!first) return route.continue();
        first = false;
        await route.fulfill({ status: 409, json: { error: 'STALE_VERSION', message: 'Changed.' } });
      });
      const drawer = await openInDrawer(page, request.requestId);
      await drawer.getByRole('button', { name: 'Deny' }).click();
      const dialog = page.getByRole('dialog', { name: `Deny ${request.requestId}` });
      await dialog.getByRole('textbox').fill('Duplicate access');
      await dialog.getByRole('button', { name: 'Deny' }).click();
      await expect(dialog.getByRole('alert')).toContainText('This request changed while you were reviewing it.');
      await expect(dialog.getByRole('textbox')).toHaveValue('Duplicate access');
      await dialog.getByRole('button', { name: 'Deny' }).click();
      await expect(drawer.getByText(/Denied by E2E Reviewer/).first()).toBeVisible();
    });

    test('422 from the server is shown on the field', async ({ page, api }) => {
      const request = await pendingRequest(api, { flagged: false });
      await page.route(`**/requests/${request.requestId}/decision`, (route) =>
        route.fulfill({ status: 422, json: { error: 'JUSTIFICATION_REQUIRED', message: 'Policy requires a justification.' } }),
      );
      const drawer = await openInDrawer(page, request.requestId);
      await drawer.getByRole('button', { name: 'Approve' }).click();
      const dialog = page.getByRole('dialog', { name: `Approve ${request.requestId}` });
      await dialog.getByRole('button', { name: 'Approve' }).click();
      await expect(dialog.getByText('Policy requires a justification.')).toBeVisible();
      await expect(dialog.getByRole('textbox')).toBeFocused();
    });

    test('network failure: nothing is shown as decided, and Try again works', async ({ page, api }) => {
      const request = await pendingRequest(api, { flagged: false });
      await page.route(`**/requests/${request.requestId}/decision`, (route) => route.abort('connectionrefused'));
      const drawer = await openInDrawer(page, request.requestId);
      await drawer.getByRole('button', { name: 'Approve' }).click();
      const dialog = page.getByRole('dialog', { name: `Approve ${request.requestId}` });
      await dialog.getByRole('button', { name: 'Approve' }).click();
      await expect(dialog.getByRole('alert')).toContainText('Your decision was not saved.');
      await expect(drawer.getByText('Pending').first()).toBeVisible();
      await page.unroute(`**/requests/${request.requestId}/decision`);
      await dialog.getByRole('button', { name: 'Try again' }).click();
      await expect(drawer.getByText(/Approved by E2E Reviewer/).first()).toBeVisible();
    });
  });
});
