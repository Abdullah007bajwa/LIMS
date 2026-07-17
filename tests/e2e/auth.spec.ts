/**
 * Authentication E2E tests
 */
import { test, expect } from '@playwright/test';
import { loginViaAPI, loginViaUI, TEST_USERS, logoutViaUI } from './helpers/auth';

test.describe('Authentication', () => {
  test('should login via API', async ({ request }) => {
    const response = await request.post('http://localhost:8000/api/v1/auth/token', {
      data: {
        username: TEST_USERS.admin.username,
        password: TEST_USERS.admin.password,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.access_token).toBeDefined();
    expect(data.token_type).toBe('bearer');
    expect(data.user.username).toBe(TEST_USERS.admin.username);
  });

  test('should fail login with wrong password', async ({ request }) => {
    const response = await request.post('http://localhost:8000/api/v1/auth/token', {
      data: {
        username: TEST_USERS.admin.username,
        password: 'wrongpassword',
      },
    });

    expect(response.status()).toBe(401);
  });

  test('should login different user roles', async ({ request }) => {
    for (const [key, user] of Object.entries(TEST_USERS)) {
      const token = await loginViaAPI(user);
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
    }
  });

  test('should login via UI', async ({ page }) => {
    await loginViaUI(page, TEST_USERS.analyst1);
    
    // Verify we're logged in (adjust based on your UI)
    await expect(page).toHaveURL(/dashboard|samples|home/);
  });

  test('should logout via UI', async ({ page }) => {
    await loginViaUI(page, TEST_USERS.analyst1);
    await logoutViaUI(page);
    
    // Verify we're logged out
    const token = await page.evaluate(() => localStorage.getItem('auth_token'));
    expect(token).toBeNull();
  });

  test('should persist authentication across page reloads', async ({ page }) => {
    const token = await loginViaAPI(TEST_USERS.analyst1);
    
    await page.addInitScript((token) => {
      localStorage.setItem('auth_token', token);
    }, token);
    
    await page.goto('http://localhost:8082');
    await page.reload();
    
    // Token should still be there
    const storedToken = await page.evaluate(() => localStorage.getItem('auth_token'));
    expect(storedToken).toBe(token);
  });
});

