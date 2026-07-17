import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright configuration for E2E testing
 * Tests the FastAPI backend + Flutter frontend
 */
export default defineConfig({
  testDir: './',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html'], 
    ['json', { outputFile: 'test-results/results.json' }],
    ['./helpers/custom-reporter.ts'], // Custom reporter that logs to single file
  ],
  
  // Global setup/teardown for logging
  globalSetup: require.resolve('./helpers/setup.ts'),
  globalTeardown: require.resolve('./helpers/teardown.ts'),
  use: {
    baseURL: process.env.FRONTEND_URL || 'http://localhost:8082',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],

  // Run backend server before tests (reuse if already running)
  webServer: [
    {
      // Try to use venv Python first, fallback to system Python
      command: process.env.PYTHON || 'python',
      args: ['-m', 'uvicorn', 'app.main:app', '--host', '0.0.0.0', '--port', '8000'],
      cwd: '../../windows-port',
      port: 8000,
      reuseExistingServer: true, // Always reuse if server is running
      timeout: 120 * 1000,
      env: {
        DATABASE_URL: process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || 'sqlite:///./senaite.db',
      },
    },
    {
      command: 'flutter',
      args: ['run', '-d', 'chrome', '--web-port', '8082'],
      cwd: '../../ui',
      port: 8082,
      reuseExistingServer: true, // Always reuse if server is running
      timeout: 180 * 1000,
    },
  ],
});

