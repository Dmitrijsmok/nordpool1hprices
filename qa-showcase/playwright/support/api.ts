import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page, Route } from '@playwright/test';

/** Dates that have a JSON fixture in ../../fixtures. Any other date answers 404 ("not published"). */
export const FIXTURE_DATES = ['2026-01-15', '2026-01-16', '2026-03-29'] as const;

const API = '**/api/prices?*';

export function fixtureBody(date: string): string {
  return readFileSync(join(__dirname, '..', '..', 'fixtures', `prices-${date}.json`), 'utf8');
}

function dateOf(route: Route): string {
  return new URL(route.request().url()).searchParams.get('date') ?? '';
}

/** Serves every price request from the shared fixtures. */
export async function mockPrices(page: Page): Promise<void> {
  await page.route(API, (route) => {
    const date = dateOf(route);
    return (FIXTURE_DATES as readonly string[]).includes(date)
      ? route.fulfill({ status: 200, contentType: 'application/json', body: fixtureBody(date) })
      : route.fulfill({ status: 404, json: { error: 'not published yet' } });
  });
}

/** Answers the next price request with a server error; later requests fall through to earlier routes. */
export async function failNextPriceRequest(page: Page, status = 500): Promise<void> {
  await page.route(API, (route) => route.fulfill({ status, json: { error: 'upstream failure' } }), { times: 1 });
}

/**
 * Holds requests for `date` until `release()` is called.
 * Lets a test observe in-between states (loading, races) without sleeping.
 */
export async function holdPrices(page: Page, date: string) {
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(API, async (route) => {
    if (dateOf(route) !== date) return route.fallback();
    await released;
    // The app may have aborted this request in the meantime; that is not a test failure.
    await route.fulfill({ status: 200, contentType: 'application/json', body: fixtureBody(date) }).catch(() => {});
  });
  return { release };
}
