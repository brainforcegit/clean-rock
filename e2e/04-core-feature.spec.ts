import { test, expect } from '@playwright/test';

test.describe('Core Business Feature Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/auth/login');
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Password').fill('testpassword123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL('/dashboard');
  });

  test('should navigate through business listing and details', async ({ page }) => {
    // Navigate to business listing
    await page.getByRole('link', { name: /business/i }).click();
    await expect(page).toHaveURL('/business');
    
    // Check if business listing page loads
    await expect(page.getByRole('heading')).toBeVisible();
    
    // If there are businesses, click on the first one
    const businessCard = page.locator('[data-testid="business-card"]').first();
    if (await businessCard.isVisible()) {
      await businessCard.click();
      // Should navigate to business detail page
      await expect(page.url()).toMatch(/\/business\/[\w-]+/);
    }
  });

  test('should access scan functionality', async ({ page }) => {
    // Navigate to scan page
    await page.getByRole('link', { name: /scan/i }).click();
    await expect(page).toHaveURL('/scan');
    
    // Check scan page loads with key elements
    await expect(page.getByRole('heading')).toBeVisible();
    
    // Check for scan form or button
    const scanButton = page.getByRole('button', { name: /scan|start|analyze/i });
    if (await scanButton.isVisible()) {
      await expect(scanButton).toBeEnabled();
    }
  });

  test('should access lead search functionality', async ({ page }) => {
    // Navigate to leads search
    await page.getByRole('link', { name: /find clients|leads/i }).click();
    
    // Should be on leads search page
    await expect(page.url()).toContain('/leads');
    
    // Check for search input
    const searchInput = page.getByRole('searchbox').or(page.getByPlaceholder(/search/i));
    await expect(searchInput).toBeVisible();
    
    // Try a sample search
    await searchInput.fill('plumber');
    await searchInput.press('Enter');
    
    // Wait for results or no results message
    await page.waitForLoadState('networkidle');
  });
});