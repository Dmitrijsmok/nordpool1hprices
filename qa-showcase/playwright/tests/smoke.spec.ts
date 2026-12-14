import { test, expect } from '@playwright/test';
import { PricesPage } from '../pages/PricesPage';

// No mocks here: the real demo server answers. Keeps the mocked suites honest about the API contract.
test('real server: today loads with 24 well-formed prices', async ({ page }) => {
  const pricesPage = new PricesPage(page);
  const response = page.waitForResponse((res) => res.url().includes('/api/prices'));

  await pricesPage.goto();

  expect((await response).status()).toBe(200);
  await expect(page.getByTestId('demo-note')).toBeVisible();
  await expect(pricesPage.rows).toHaveCount(24);
  for (const text of await pricesPage.rows.getByTestId('price-value').allTextContents()) {
    expect(text).toMatch(/^-?\d+\.\d{4}$/);
  }
});
