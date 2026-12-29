import { test, expect } from '@playwright/test';

test('ArtFlow Infinite launches into its branded entry surface', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/ARTFLOW INFINITE/i);
  await expect(page.getByRole('heading', { name: /ARTFLOW.*INFINITE/i })).toBeVisible();
});

test('the visual workspace is present in the document', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#visual-stage')).toHaveCount(1);
});
