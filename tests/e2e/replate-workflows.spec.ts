import { test, expect } from '@playwright/test';

test.describe('RePlate AI Core Role Workflows', () => {
  test('landing page renders and navigates to login', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Turn Surplus Food Into Someone's Hope\./i })
    ).toBeVisible();
    await page.getByRole('link', { name: /Sign In to Workspace/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test('donor signs in, opens add donation, and creates a new batch', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /donor@replate\.ai/i }).click();
    await page.getByRole('button', { name: /^Sign In$/i }).click();

    await expect(page).toHaveURL(/\/donor/);
    await expect(page.getByText(/Donor Command Center/i)).toBeVisible();

    await page.getByRole('link', { name: /Add Donation/i }).first().click();
    await expect(page).toHaveURL(/\/donor\/donations\/new/);

    await page.getByLabel(/Food Name/i).fill('Roasted Pumpkin Soup Pans');
    await page.getByRole('button', { name: /Publish Donation/i }).click();

    await expect(page).toHaveURL(/\/donations\/don-/);
    await expect(page.getByText('Roasted Pumpkin Soup Pans')).toBeVisible();
  });

  test('ngo signs in and accesses matching map', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /ngo@replate\.ai/i }).click();
    await page.getByRole('button', { name: /^Sign In$/i }).click();

    await expect(page).toHaveURL(/\/ngo/);
    await page.getByRole('link', { name: /Open Matching Map/i }).click();
    await expect(page).toHaveURL(/\/matching/);
    await expect(page.getByText(/Ranked NGO Recommendations/i)).toBeVisible();
  });

  test('food safety page enforces human verification boundary', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /admin@replate\.ai/i }).click();
    await page.getByRole('button', { name: /^Sign In$/i }).click();

    await expect(page).toHaveURL(/\/admin/);
    await page.getByRole('link', { name: /Food Safety/i }).click();
    await expect(page.getByText(/AI predictions NEVER certify food safety/i)).toBeVisible();
  });
});
