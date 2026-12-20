import { defineConfig, devices } from '@playwright/test';
import baseConfig from './playwright.config';

// Visual regression, kept apart from the functional suites on purpose:
// screenshots depend on OS font rendering, so baselines are stored per platform
// (__screenshots__/linux, __screenshots__/win32, ...). `npm run verify` records the baseline
// on the first run on a new OS. Renders are byte-identical on one machine, so the
// comparison stays at Playwright's strict default: any changed pixel beyond anti-aliasing noise fails.
//   npm run test:visual            compare
//   npm run test:visual:update     re-record after an intended UI change (review the diff first)
export default defineConfig({
  ...baseConfig,
  testDir: './playwright/visual',
  testMatch: '**/*.visual.ts',
  snapshotPathTemplate: '{testDir}/__screenshots__/{platform}/{projectName}/{arg}{ext}',
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 900, height: 1100 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
