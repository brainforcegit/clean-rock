import { test, expect } from '@playwright/test';

test.describe('Protected Route Guards', () => {
  test('should redirect unauthenticated users to signup page', async ({ page }) => {
    // Try to access protected routes without authentication
    const protectedRoutes = [
      '/dashboard',
      '/scan',
      '/citations',
      '/leads/search',
      '/gbp',
      '/business',
      '/marketing-assets',
      '/review-booster',
    ];

    for (const route of protectedRoutes) {
      await page.goto(route);
      // Should redirect to signup page
      await expect(page).toHaveURL('/auth/signup');
    }
  });

  test('should prevent authenticated users from accessing auth pages', async ({ page }) => {
    // First login
    await page.goto('/auth/login');
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Password').fill('testpassword123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL('/dashboard');
    
    // Try to access auth pages while logged in
    await page.goto('/auth/login');
    await expect(page).toHaveURL('/dashboard');
    
    await page.goto('/auth/signup');
    await expect(page).toHaveURL('/dashboard');
  });

  test('should maintain auth state across page refreshes', async ({ page }) => {
    // Login
    await page.goto('/auth/login');
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Password').fill('testpassword123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL('/dashboard');
    
    // Refresh page
    await page.reload();
    
    // Should still be on dashboard
    await expect(page).toHaveURL('/dashboard');
    await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
  });
});