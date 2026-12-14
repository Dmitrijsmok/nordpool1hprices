import { test, expect } from '../fixtures';
import { failNextPriceRequest, holdPrices } from '../support/api';

test.describe('Loading, empty and error states', () => {
  test('shows a loading state until prices arrive', async ({ pricesPage, page }) => {
    const { release } = await holdPrices(page, '2026-01-15');

    await pricesPage.goto('2026-01-15');
    await expect(pricesPage.loading).toBeVisible();
    await expect(pricesPage.results).toBeHidden();

    release();

    await expect(pricesPage.rows).toHaveCount(24);
    await expect(pricesPage.loading).toBeHidden();
  });

  test('a server error can be retried', async ({ pricesPage, page }) => {
    await failNextPriceRequest(page, 500);

    await pricesPage.goto('2026-01-15');
    await expect(pricesPage.error).toBeVisible();
    await expect(pricesPage.errorMessage).toHaveText('Could not load prices. Server responded with 500');

    await pricesPage.retry.click();

    await expect(pricesPage.error).toBeHidden();
    await expect(pricesPage.rows).toHaveCount(24);
  });

  test('a network failure shows the error state', async ({ pricesPage, page }) => {
    await page.route('**/api/prices?*', (route) => route.abort('internetdisconnected'));

    await pricesPage.goto('2026-01-15');

    await expect(pricesPage.error).toBeVisible();
    await expect(pricesPage.errorMessage).toContainText('Could not load prices.');
  });

  test('a day without published prices shows the empty state', async ({ pricesPage }) => {
    await pricesPage.goto('2026-01-17'); // no fixture -> 404

    await expect(pricesPage.empty).toBeVisible();
    await expect(pricesPage.results).toBeHidden();
    await expect(pricesPage.error).toBeHidden();
  });
});
