/**
 * Authentication helpers for E2E tests
 */
import { Page, expect } from '@playwright/test';
import logger from './logger';

declare const process: { env?: { API_URL?: string; FRONTEND_URL?: string } } | undefined;
const API_BASE_URL = (process?.env?.API_URL) || 'http://localhost:8000/api/v1';
const FRONTEND_URL = (process?.env?.FRONTEND_URL) || 'http://localhost:8082';

export interface TestUser {
  username: string;
  password: string;
  role: string;
}

export const TEST_USERS: Record<string, TestUser> = {
  admin: { username: 'admin', password: 'password123', role: 'LabManager' },
  labmanager1: { username: 'labmanager1', password: 'password123', role: 'LabManager' },
  analyst1: { username: 'analyst1', password: 'password123', role: 'Analyst' },
  analyst2: { username: 'analyst2', password: 'password123', role: 'Analyst' },
  verifier1: { username: 'verifier1', password: 'password123', role: 'Verifier' },
  client1: { username: 'client1', password: 'password123', role: 'Client' },
  sampler1: { username: 'sampler1', password: 'password123', role: 'Sampler' },
};

/**
 * Login via API and return JWT token
 */
export async function loginViaAPI(user: TestUser): Promise<string> {
  const url = `${API_BASE_URL}/auth/token`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: user.username,
      password: user.password,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Could not read error response');
    logger.error(`Login failed for user: ${user.username}`, {
      url,
      status: response.status,
      statusText: response.statusText,
      error: errorText,
    });
    throw new Error(`Login failed: ${response.status} ${response.statusText}: ${errorText}`);
  }
  
  const data = await response.json();
  if (!data.access_token) {
    logger.error(`No access_token in login response`, {
      username: user.username,
      response: data,
    });
    throw new Error(`No access_token in response: ${JSON.stringify(data)}`);
  }
  
  logger.info(`Login successful: ${user.username}`, {
    username: user.username,
    role: user.role,
  });
  
  return data.access_token;
}

/**
 * Login via UI (if frontend has login page)
 */
export async function loginViaUI(page: Page, user: TestUser): Promise<void> {
  await page.goto(FRONTEND_URL);
  
  // Wait for login form (adjust selectors based on your Flutter UI)
  await page.waitForSelector('[data-test=login-form]', { timeout: 10000 }).catch(() => {
    // If no login form, try direct navigation
    console.log('No login form found, attempting direct navigation');
  });

  // Fill login form if exists
  const emailField = page.locator('[data-test=email]').or(page.locator('input[type="email"]')).or(page.locator('input[name="username"]'));
  const passwordField = page.locator('[data-test=password]').or(page.locator('input[type="password"]'));
  const loginButton = page.locator('[data-test=login]').or(page.locator('button:has-text("Login")')).or(page.locator('button:has-text("Sign in")'));

  if (await emailField.count() > 0) {
    await emailField.fill(user.username);
    await passwordField.fill(user.password);
    await loginButton.click();
  } else {
    // Store token in localStorage for SPA
    const token = await loginViaAPI(user);
    await page.addInitScript((token: string, userData: any) => {
      localStorage.setItem('auth_token', token);
      localStorage.setItem('auth_user', JSON.stringify(userData));
    }, token, { username: user.username, role: user.role });
  }

  // Wait for dashboard or main app
  await page.waitForURL(/dashboard|samples|home/, { timeout: 10000 });
}

/**
 * Set authentication token in page context
 */
export async function setAuthToken(page: Page, token: string): Promise<void> {
  await page.addInitScript((token: string) => {
    localStorage.setItem('auth_token', token);
  }, token);
  
  // Reload page to apply token
  await page.reload();
}

/**
 * Logout from UI
 */
export async function logoutViaUI(page: Page): Promise<void> {
  const logoutButton = page.locator('[data-test=logout]').or(page.locator('button:has-text("Logout")')).or(page.locator('button:has-text("Sign out")'));
  
  if (await logoutButton.count() > 0) {
    await logoutButton.click();
    await page.waitForURL(/login|auth/, { timeout: 5000 });
  } else {
    // Clear localStorage
    await page.evaluate(() => {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
    });
    await page.reload();
  }
}

