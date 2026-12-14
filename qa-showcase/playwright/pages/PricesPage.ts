import { expect, type Locator, type Page } from '@playwright/test';

export class PricesPage {
  readonly currentDate: Locator;
  readonly prevDay: Locator;
  readonly nextDay: Locator;
  readonly vatToggle: Locator;
  readonly threshold: Locator;
  readonly windowSelect: Locator;
  readonly rows: Locator;
  readonly cheapRows: Locator;
  readonly windowRows: Locator;
  readonly loading: Locator;
  readonly error: Locator;
  readonly errorMessage: Locator;
  readonly retry: Locator;
  readonly empty: Locator;
  readonly results: Locator;
  readonly summary: { min: Locator; max: Locator; avg: Locator; window: Locator; cheapCount: Locator };

  constructor(readonly page: Page) {
    const id = (testId: string) => page.getByTestId(testId);
    this.currentDate = id('current-date');
    this.prevDay = page.getByRole('button', { name: 'Previous day' });
    this.nextDay = page.getByRole('button', { name: 'Next day' });
    this.vatToggle = page.getByLabel('Include VAT (21%)');
    this.threshold = page.getByLabel('Cheap below (EUR/kWh)');
    this.windowSelect = page.getByLabel('Cheapest window');
    this.rows = id('price-row');
    this.cheapRows = this.rows.and(page.locator('[data-cheap="true"]'));
    this.windowRows = this.rows.and(page.locator('[data-window="true"]'));
    this.loading = id('loading');
    this.error = id('error');
    this.errorMessage = id('error-message');
    this.retry = page.getByRole('button', { name: 'Try again' });
    this.empty = id('empty');
    this.results = id('results');
    this.summary = {
      min: id('summary-min'),
      max: id('summary-max'),
      avg: id('summary-avg'),
      window: id('summary-window'),
      cheapCount: id('summary-cheap-count'),
    };
  }

  async goto(date?: string): Promise<void> {
    await this.page.goto(date ? `/?date=${date}` : '/');
  }

  /** Opens a day and waits until its prices are on screen. */
  async open(date: string, expectedRows = 24): Promise<void> {
    await this.goto(date);
    await expect(this.currentDate).toHaveText(date);
    await expect(this.rows).toHaveCount(expectedRows);
  }

  row(hour: string): Locator {
    return this.rows.and(this.page.locator(`[data-hour="${hour}"]`));
  }

  price(hour: string): Locator {
    return this.row(hour).getByTestId('price-value');
  }

  hoursOf(rows: Locator): Promise<string[]> {
    return rows.evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.hour ?? ''));
  }
}
