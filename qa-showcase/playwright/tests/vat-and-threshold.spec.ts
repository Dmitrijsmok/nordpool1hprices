import { test, expect } from '../fixtures';

test.describe('VAT and cheap-hour threshold', () => {
  test.beforeEach(async ({ pricesPage }) => {
    await pricesPage.open('2026-01-15');
  });

  test('VAT toggle switches between gross and net prices', async ({ pricesPage }) => {
    await expect(pricesPage.vatToggle).toBeChecked(); // default: prices as the consumer pays them

    await pricesPage.vatToggle.uncheck();

    await expect(pricesPage.price('04:00')).toHaveText('0.0453');
    await expect(pricesPage.summary.avg).toHaveText('0.1104');
  });

  test('threshold marks cheap hours and the count follows VAT', async ({ pricesPage }) => {
    // Default threshold 0.08 EUR/kWh, VAT on.
    await expect(pricesPage.summary.cheapCount).toHaveText('4');
    expect(await pricesPage.hoursOf(pricesPage.cheapRows)).toEqual(['02:00', '03:00', '04:00', '05:00']);

    await pricesPage.vatToggle.uncheck();
    await expect(pricesPage.summary.cheapCount).toHaveText('6');

    await pricesPage.vatToggle.check();
    await pricesPage.threshold.fill('0.06');
    await expect(pricesPage.summary.cheapCount).toHaveText('2');
    expect(await pricesPage.hoursOf(pricesPage.cheapRows)).toEqual(['03:00', '04:00']);
  });

  test('an empty threshold turns highlighting off', async ({ pricesPage }) => {
    await pricesPage.threshold.clear();

    await expect(pricesPage.summary.cheapCount).toHaveText('–');
    await expect(pricesPage.cheapRows).toHaveCount(0);
  });

  test('preferences survive a reload', async ({ pricesPage, page }) => {
    await pricesPage.vatToggle.uncheck();
    await pricesPage.threshold.fill('0.06');
    await pricesPage.windowSelect.selectOption('2');

    await page.reload();

    await expect(pricesPage.vatToggle).not.toBeChecked();
    await expect(pricesPage.threshold).toHaveValue('0.06');
    await expect(pricesPage.windowSelect).toHaveValue('2');
    await expect(pricesPage.summary.window).toHaveText('03:00–05:00, avg 0.0470');
  });
});
