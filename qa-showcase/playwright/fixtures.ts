import { test as base } from '@playwright/test';
import { PricesPage } from './pages/PricesPage';
import { mockPrices } from './support/api';

type Fixtures = {
  /** Page object with the price API already mocked from the shared fixtures. */
  pricesPage: PricesPage;
};

export const test = base.extend<Fixtures>({
  pricesPage: async ({ page }, use) => {
    await mockPrices(page);
    await use(new PricesPage(page));
  },
});

export { expect } from '@playwright/test';
