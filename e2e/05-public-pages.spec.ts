import { test, expect } from '@playwright/test';

test.describe('Public Page Access', () => {
  test('should access public share pages without authentication', async ({ page }) => {
    // Test share-info page (example public page)
    await page.goto('/share-info');
    
    // Should load without redirect
    await expect(page).toHaveURL('/share-info');
    
    // Page should have content
    await expect(page.getByRole('heading')).toBeVisible();
  });

  test('should access embed pages without authentication', async ({ page }) => {
    // Test embed view (using example ID)
    await page.goto('/embed/test-widget');
    
    // Should not redirect to auth
    await expect(page.url()).toContain('/embed/');
    
    // Check embed container exists
    const embedContainer = page.locator('[data-testid="embed-container"]').or(page.locator('main'));
    await expect(embedContainer).toBeVisible();
  });

  test('should redirect root path to signup for unauthenticated users', async ({ page }) => {
    // Go to root path
    await page.goto('/');
    
    // Should redirect to signup
    await expect(page).toHaveURL('/auth/signup');
    
    // Signup page should load
    await expect(page.getByRole('heading', { name: /sign up|create account/i })).toBeVisible();
  });

  test('should handle 404 pages gracefully', async ({ page }) => {
    // Navigate to non-existent page
    await page.goto('/non-existent-page-12345');
    
    // Should show 404 or redirect appropriately
    const pageContent = await page.textContent('body');
    
    // Either shows 404 message or redirects to auth
    const is404 = pageContent?.toLowerCase().includes('404') || 
                  pageContent?.toLowerCase().includes('not found');
    const isAuthRedirect = page.url().includes('/auth/');
    
    expect(is404 || isAuthRedirect).toBeTruthy();
  });
});