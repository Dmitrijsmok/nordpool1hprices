import { test, expect } from '../fixtures';
import { holdPrices } from '../support/api';

// 14:30 in Riga. The browser time zone is pinned to Europe/Riga in playwright.config.ts.
const NOW = new Date('2026-01-15T14:30:00+02:00');

test.describe('Day navigation', () => {
  test('next and previous load the matching day and keep the URL in sync', async ({ pricesPage, page }) => {
    await pricesPage.open('2026-01-15');

    const nextRequest = page.waitForRequest((req) => req.url().includes('/api/prices?date=2026-01-16'));
    await pricesPage.nextDay.click();
    await nextRequest;
    await expect(pricesPage.currentDate).toHaveText('2026-01-16');
    await expect(pricesPage.price('03:00')).toHaveText('-0.0058');
    await expect(page).toHaveURL(/[?&]date=2026-01-16\b/);

    await pricesPage.prevDay.click();
    await expect(pricesPage.currentDate).toHaveText('2026-01-15');
    await expect(pricesPage.price('03:00')).toHaveText('0.0590');
  });

  test('defaults to today and highlights the current hour', async ({ pricesPage, page }) => {
    await page.clock.setFixedTime(NOW);
    await pricesPage.goto();

    await expect(pricesPage.currentDate).toHaveText('2026-01-15');
    const current = pricesPage.rows.and(page.locator('[aria-current="time"]'));
    await expect(current).toHaveCount(1);
    await expect(current).toHaveAttribute('data-hour', '14:00');
  });

  test('does not go past tomorrow (day-ahead prices)', async ({ pricesPage, page }) => {
    await page.clock.setFixedTime(NOW);

    await pricesPage.open('2026-01-16');
    await expect(pricesPage.nextDay).toBeDisabled();

    await pricesPage.prevDay.click();
    await expect(pricesPage.nextDay).toBeEnabled();
    await expect(pricesPage.rows.and(page.locator('[aria-current="time"]'))).toHaveCount(1);
  });

  test('an invalid date in the URL falls back to today', async ({ pricesPage, page }) => {
    await page.clock.setFixedTime(NOW);
    await pricesPage.goto('2026-02-30');

    await expect(pricesPage.currentDate).toHaveText('2026-01-15');
    await expect(page).toHaveURL(/[?&]date=2026-01-15\b/);
  });

  test('a slow response for the previous day never replaces the new day', async ({ pricesPage, page }) => {
    await holdPrices(page, '2026-01-15'); // never released: the response stays in flight

    await pricesPage.goto('2026-01-15');
    await expect(pricesPage.loading).toBeVisible();

    const staleRequestCancelled = page.waitForEvent('requestfailed', (req) => req.url().includes('date=2026-01-15'));
    await pricesPage.nextDay.click();

    await staleRequestCancelled;
    await expect(pricesPage.currentDate).toHaveText('2026-01-16');
    await expect(pricesPage.price('03:00')).toHaveText('-0.0058');
  });
});
