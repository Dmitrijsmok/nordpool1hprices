import { defineConfig } from 'cypress';

export default defineConfig({
  fixturesFolder: 'fixtures', // the same JSON fixtures the Playwright suite uses
  video: false,
  screenshotOnRunFailure: true,
  // No retries: a test that needs a retry to pass is a bug to fix, not to hide.
  retries: 0,
  reporter: 'junit',
  reporterOptions: {
    mochaFile: 'reports/cypress/junit-[hash].xml',
    toConsole: false,
  },
  e2e: {
    baseUrl: 'http://127.0.0.1:4173',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
  },
});
