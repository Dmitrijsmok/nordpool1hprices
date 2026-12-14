import { test, expect } from '../fixtures';

// Fixture prices are hand-picked so every expected value below can be checked with a calculator:
// EUR/MWh / 1000 * 1.21 (VAT), rounded to 4 decimals.
test.describe('Price table', () => {
  test('shows one row per hour with VAT-inclusive prices and a summary', async ({ pricesPage }) => {
    await pricesPage.open('2026-01-15');

    await expect(pricesPage.price('04:00')).toHaveText('0.0548'); // 45.30 EUR/MWh
    await expect(pricesPage.price('18:00')).toHaveText('0.2545'); // 210.35 EUR/MWh
    await expect(pricesPage.summary.min).toHaveText('0.0548 at 04:00');
    await expect(pricesPage.summary.max).toHaveText('0.2545 at 18:00');
    await expect(pricesPage.summary.avg).toHaveText('0.1336');
  });

  test('marks the cheapest window and recalculates it for another length', async ({ pricesPage }) => {
    await pricesPage.open('2026-01-15');

    await expect(pricesPage.summary.window).toHaveText('03:00–06:00, avg 0.0593');
    expect(await pricesPage.hoursOf(pricesPage.windowRows)).toEqual(['03:00', '04:00', '05:00']);

    await pricesPage.windowSelect.selectOption('1');
    await expect(pricesPage.summary.window).toHaveText('04:00–05:00, avg 0.0548');
    await expect(pricesPage.windowRows).toHaveCount(1);
  });

  test('handles negative prices', async ({ pricesPage }) => {
    await pricesPage.open('2026-01-16');

    await expect(pricesPage.price('03:00')).toHaveText('-0.0058');
    await expect(pricesPage.summary.min).toHaveText('-0.0058 at 03:00');
    await expect(pricesPage.summary.window).toHaveText('02:00–05:00, avg -0.0026');
    await expect(pricesPage.row('03:00')).toHaveAttribute('data-cheap', 'true');
  });

  test('renders a 23-hour day when clocks go forward', async ({ pricesPage }) => {
    await pricesPage.open('2026-03-29', 23);

    await expect(pricesPage.row('02:00')).toContainText('02:00–04:00');
    await expect(pricesPage.row('03:00')).toHaveCount(0);
  });
});
