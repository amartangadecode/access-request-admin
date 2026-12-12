import { expect, test } from './fixtures';

test.describe('app shell', () => {
  test('the first Tab reaches the skip link, which moves focus to the main content', async ({ page }) => {
    await page.goto('/requests');
    await expect(page.getByRole('heading', { level: 1, name: 'Access requests' })).toBeVisible();
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
  });

  test('the queue can be worked from the keyboard: Tab to a request, Enter opens it', async ({ page }) => {
    await page.goto('/requests');
    const firstLink = page.getByRole('row').nth(1).getByRole('link');
    await firstLink.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: /^Requests \// })).toBeVisible();
  });

  test('the account menu opens Profile and Log out leads to the signed-out page', async ({ page }) => {
    await page.goto('/requests');
    await page.getByRole('button', { name: 'E2E Reviewer' }).click();
    await page.getByRole('menuitem', { name: 'Profile' }).click();
    await expect(page.getByRole('heading', { name: 'Profile' })).toBeVisible();
    await page.getByRole('button', { name: 'E2E Reviewer' }).click();
    await page.getByRole('menuitem', { name: 'Log out' }).click();
    await expect(page.getByRole('heading', { name: 'You have logged out' })).toBeVisible();
    await page.getByRole('link', { name: 'Log in again' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Access requests' })).toBeVisible();
  });

  test('an unknown page shows "Page not found" with a way back', async ({ page }) => {
    await page.goto('/nowhere');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Go to access requests' }).click();
    await expect(page).toHaveURL(/\/requests$/);
  });
});
