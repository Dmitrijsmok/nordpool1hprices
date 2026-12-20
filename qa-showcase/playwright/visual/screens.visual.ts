import { test, expect } from '../fixtures';
import { failNextPriceRequest } from '../support/api';

// Fixed clock (14:30 Riga) + fixture data: every pixel on these screens is deterministic.
const NOW = new Date('2026-01-15T14:30:00+02:00');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

test('today: current hour, cheap hours and cheapest window', async ({ pricesPage, page }) => {
  await pricesPage.open('2026-01-15');
  await expect(page).toHaveScreenshot('today.png', { fullPage: true });
});

test('negative prices without VAT and a higher threshold', async ({ pricesPage, page }) => {
  await pricesPage.open('2026-01-16');
  await pricesPage.vatToggle.uncheck();
  await pricesPage.threshold.fill('0.05');
  await pricesPage.windowSelect.selectOption('4');
  await expect(pricesPage.summary.window).toContainText('avg');
  await expect(page).toHaveScreenshot('negative-no-vat.png', { fullPage: true });
});

test('23-hour DST day', async ({ pricesPage, page }) => {
  await pricesPage.open('2026-03-29', 23);
  await expect(page).toHaveScreenshot('dst-23h.png', { fullPage: true });
});

test('error state', async ({ pricesPage, page }) => {
  await failNextPriceRequest(page, 500);
  await pricesPage.goto('2026-01-15');
  await expect(pricesPage.error).toBeVisible();
  await expect(page).toHaveScreenshot('error.png');
});

test('empty state (prices not published yet)', async ({ pricesPage, page }) => {
  await pricesPage.goto('2026-01-17');
  await expect(pricesPage.empty).toBeVisible();
  await expect(page).toHaveScreenshot('empty.png');
});
