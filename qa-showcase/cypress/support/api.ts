/** Dates that have a JSON fixture in ../../fixtures. Any other date answers 404 ("not published"). */
export const FIXTURE_DATES = ['2026-01-15', '2026-01-16', '2026-03-29'];

const API = { method: 'GET', pathname: '/api/prices' } as const;

/** Serves every price request from the shared fixtures. Alias: @prices */
export function mockPrices(): void {
  cy.intercept(API, (req) => {
    const date = String(req.query.date ?? '');
    if (FIXTURE_DATES.includes(date)) req.reply({ fixture: `prices-${date}.json` });
    else req.reply(404, { error: 'not published yet' });
  }).as('prices');
}

/** Answers the next price request with a server error. Later intercepts win, `times: 1` makes it one-shot. */
export function failNextPriceRequest(statusCode = 500): void {
  cy.intercept({ ...API, times: 1 }, { statusCode, body: { error: 'upstream failure' } }).as('failedPrices');
}

/**
 * Holds requests for `date` until `release()` is called.
 * Lets a test observe in-between states (loading, races) without cy.wait(ms).
 */
export function holdPrices(date: string): { release: () => void } {
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  cy.intercept({ ...API, query: { date } }, (req) =>
    released.then(() => req.reply({ fixture: `prices-${date}.json` })),
  ).as('heldPrices');
  return { release: () => release() };
}
