
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  // Directory containing E2E tests
  testDir: './tests',

  // Allow tests to run in parallel locally
  fullyParallel: true,

  // Prevent test.only from being committed to CI
  forbidOnly: !!process.env.CI,

  // Retry failed tests once on CI
  retries: process.env.CI ? 1 : 0,

  // Use one worker on CI for stability
  workers: process.env.CI ? 1 : undefined,

  // Treat flaky tests as failures on CI
  failOnFlakyTests: !!process.env.CI,

  // Generate an HTML test report
  reporter: 'html',

  // Shared settings for all browsers
  use: {
    baseURL: 'http://127.0.0.1:5173',

    // Capture a trace when retrying a failed test
    trace: 'on-first-retry',
  },

  // Browser projects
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

  // Automatically start the Vite development server
  webServer: {
    command:
      'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',

    url: 'http://127.0.0.1:5173',

    // Reuse a local server, but start a fresh one on CI
    reuseExistingServer: !process.env.CI,

    timeout: 60_000,
  },
});
