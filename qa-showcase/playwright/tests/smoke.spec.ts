import { test, expect } from '@playwright/test';
import { PricesPage } from '../pages/PricesPage';
import { contractProblems } from '../../contracts/validate.mjs';

// No mocks here: the real demo server answers. Keeps the mocked suites honest about the API contract.
test('real server: today loads with 24 well-formed prices', async ({ page }) => {
  const pricesPage = new PricesPage(page);
  const response = page.waitForResponse((res) => res.url().includes('/api/prices'));

  await pricesPage.goto();

  expect((await response).status()).toBe(200);
  expect(contractProblems('prices', await (await response).json())).toEqual([]);
  await expect(page.getByTestId('demo-note')).toBeVisible();
  await expect(pricesPage.rows).toHaveCount(24);
  for (const text of await pricesPage.rows.getByTestId('price-value').allTextContents()) {
    expect(text).toMatch(/^-?\d+\.\d{4}$/);
  }
});

// Same schemas the fixtures are checked against (tests/contract), now on live answers.
test('real server: error answers match the error contract', async ({ request }) => {
  for (const [url, status] of [
    ['/api/prices?date=2026-02-30', 400],
    ['/api/prices', 400],
    ['/api/prices?date=2999-01-01', 404],
  ] as const) {
    const res = await request.get(url);
    expect(res.status(), url).toBe(status);
    expect(contractProblems('error', await res.json()), url).toEqual([]);
  }
});
