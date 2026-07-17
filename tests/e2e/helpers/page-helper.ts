/**
 * Page helper utilities for E2E tests
 * Captures frontend console errors and logs
 */
import { Page } from '@playwright/test';
import logger from './logger';

/**
 * Setup page to capture console errors and logs
 */
export async function setupPageLogging(page: Page): Promise<void> {
  // Capture console errors
  page.on('console', (msg) => {
    const type = msg.type();
    const text = msg.text();
    
    if (type === 'error') {
      logger.error(`Frontend Console Error: ${text}`, {
        type: 'console',
        location: msg.location(),
      });
    } else if (type === 'warning') {
      logger.warn(`Frontend Console Warning: ${text}`, {
        type: 'console',
        location: msg.location(),
      });
    } else {
      logger.debug(`Frontend Console ${type}: ${text}`, {
        type: 'console',
        location: msg.location(),
      });
    }
  });

  // Capture page errors
  page.on('pageerror', (error) => {
    logger.error(`Frontend Page Error: ${error.message}`, {
      type: 'pageerror',
      stack: error.stack,
      name: error.name,
    });
  });

  // Capture request failures
  page.on('requestfailed', (request) => {
    logger.error(`Frontend Request Failed: ${request.method()} ${request.url()}`, {
      type: 'requestfailed',
      method: request.method(),
      url: request.url(),
      failure: request.failure()?.errorText,
    });
  });

  // Capture response errors
  page.on('response', (response) => {
    if (response.status() >= 400) {
      logger.error(`Frontend Response Error: ${response.status()} ${response.url()}`, {
        type: 'response',
        status: response.status(),
        url: response.url(),
        headers: response.headers(),
      });
    }
  });
}

/**
 * Wait for Flutter app to be ready
 */
export async function waitForFlutterApp(page: Page, timeout = 30000): Promise<void> {
  try {
    // Wait for Flutter app to initialize
    await page.waitForFunction(
      () => {
        // Check if Flutter app is loaded
        return window.flutter !== undefined || 
               document.querySelector('flt-glass-pane') !== null ||
               document.body.innerHTML.length > 100;
      },
      { timeout }
    );
    logger.info('Flutter app loaded successfully');
  } catch (error) {
    logger.warn('Flutter app may not be fully loaded', { error });
  }
}

/**
 * Wait for element with multiple selector strategies
 */
export async function waitForElement(
  page: Page,
  selectors: string[],
  options?: { timeout?: number; visible?: boolean }
): Promise<void> {
  const timeout = options?.timeout || 10000;
  const visible = options?.visible !== false;

  for (const selector of selectors) {
    try {
      await page.waitForSelector(selector, { timeout, state: visible ? 'visible' : 'attached' });
      logger.debug(`Element found: ${selector}`);
      return;
    } catch (error) {
      // Try next selector
      continue;
    }
  }

  throw new Error(`None of the selectors found: ${selectors.join(', ')}`);
}

/**
 * Click element with multiple selector strategies
 */
export async function clickElement(
  page: Page,
  selectors: string[],
  options?: { timeout?: number }
): Promise<void> {
  const timeout = options?.timeout || 10000;

  for (const selector of selectors) {
    try {
      const element = page.locator(selector).first();
      if (await element.count() > 0) {
        await element.click({ timeout });
        logger.debug(`Clicked element: ${selector}`);
        return;
      }
    } catch (error) {
      // Try next selector
      continue;
    }
  }

  throw new Error(`None of the selectors clickable: ${selectors.join(', ')}`);
}

/**
 * Fill input with multiple selector strategies
 */
export async function fillInput(
  page: Page,
  selectors: string[],
  value: string,
  options?: { timeout?: number }
): Promise<void> {
  const timeout = options?.timeout || 10000;

  for (const selector of selectors) {
    try {
      const element = page.locator(selector).first();
      if (await element.count() > 0) {
        await element.fill(value, { timeout });
        logger.debug(`Filled input: ${selector} = ${value}`);
        return;
      }
    } catch (error) {
      // Try next selector
      continue;
    }
  }

  throw new Error(`None of the selectors fillable: ${selectors.join(', ')}`);
}

/**
 * Get text content with multiple selector strategies
 */
export async function getTextContent(
  page: Page,
  selectors: string[]
): Promise<string | null> {
  for (const selector of selectors) {
    try {
      const element = page.locator(selector).first();
      if (await element.count() > 0) {
        const text = await element.textContent();
        logger.debug(`Got text from: ${selector} = ${text}`);
        return text;
      }
    } catch (error) {
      // Try next selector
      continue;
    }
  }

  return null;
}

/**
 * Wait for navigation to complete
 */
export async function waitForNavigation(
  page: Page,
  urlPattern?: string | RegExp,
  timeout = 30000
): Promise<void> {
  try {
    if (urlPattern) {
      await page.waitForURL(urlPattern, { timeout });
    } else {
      await page.waitForLoadState('networkidle', { timeout });
    }
    logger.debug(`Navigation completed: ${page.url()}`);
  } catch (error) {
    logger.warn('Navigation timeout or error', { url: page.url(), error });
  }
}


