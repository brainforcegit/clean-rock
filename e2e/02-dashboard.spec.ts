import { test, expect } from '@playwright/test';

test.describe('Dashboard Access', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/auth/login');
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Password').fill('testpassword123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL('/dashboard');
  });

  test('should load dashboard with key navigation elements', async ({ page }) => {
    // Check main navigation items are visible
    await expect(page.getByRole('link', { name: /dashboard/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /track rankings/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /find clients/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /gbp/i })).toBeVisible();
    
    // Check dashboard content loads
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('should navigate to main features from dashboard', async ({ page }) => {
    // Navigate to scan page
    await page.getByRole('link', { name: /scan/i }).click();
    await expect(page).toHaveURL('/scan');
    
    // Navigate back to dashboard
    await page.getByRole('link', { name: /dashboard/i }).click();
    await expect(page).toHaveURL('/dashboard');
    
    // Navigate to citations
    await page.getByRole('link', { name: /citations/i }).click();
    await expect(page).toHaveURL('/citations');
  });

  test('should show user menu with logout option', async ({ page }) => {
    // Find user menu button (usually with avatar or menu icon)
    const userMenu = page.getByRole('button', { name: /menu|user|account/i });
    await expect(userMenu).toBeVisible();
    
    // Click to open menu
    await userMenu.click();
    
    // Check logout option is available
    await expect(page.getByRole('menuitem', { name: /log out|sign out/i })).toBeVisible();
  });
});