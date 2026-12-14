import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './playwright/tests',
  fullyParallel: true,
  forbidOnly: isCI,
  // No retries: a test that needs a retry to pass is a bug to fix, not to hide.
  retries: 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI
    ? [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'reports/playwright/junit.xml' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    // Fixed locale and time zone: "today" and "current hour" must not depend on the machine.
    locale: 'en-GB',
    timezoneId: 'Europe/Riga',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node server/server.mjs',
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !isCI,
    env: { PORT: String(PORT) },
  },
});
