import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../fixtures';

const BLOCKING = ['serious', 'critical'];

test.describe('Accessibility', () => {
  test('loaded page has no serious or critical axe violations', async ({ pricesPage, page }) => {
    await pricesPage.open('2026-01-15');

    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const blocking = violations.filter((v) => BLOCKING.includes(v.impact ?? ''));

    expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test('controls are reachable and usable from the keyboard', async ({ pricesPage, page }) => {
    await pricesPage.open('2026-01-15');

    await pricesPage.vatToggle.focus();
    await page.keyboard.press('Space');

    await expect(pricesPage.vatToggle).not.toBeChecked();
    await expect(pricesPage.price('04:00')).toHaveText('0.0453');
  });
});
