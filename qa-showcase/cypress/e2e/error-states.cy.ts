import { failNextPriceRequest, holdPrices, mockPrices } from '../support/api';
import { pricesPage } from '../pages/pricesPage';

describe('Loading, empty and error states', () => {
  beforeEach(() => mockPrices());

  it('shows a loading state until prices arrive', () => {
    const { release } = holdPrices('2026-01-15');

    pricesPage.visit('2026-01-15');
    pricesPage.loading().should('be.visible');
    pricesPage.results().should('not.be.visible');

    cy.then(release);

    pricesPage.rows().should('have.length', 24);
    pricesPage.loading().should('not.be.visible');
  });

  it('a server error can be retried', () => {
    failNextPriceRequest(500);

    pricesPage.visit('2026-01-15');
    pricesPage.error().should('be.visible');
    pricesPage.errorMessage().should('have.text', 'Could not load prices. Server responded with 500');

    pricesPage.retry().click();

    pricesPage.error().should('not.be.visible');
    pricesPage.rows().should('have.length', 24);
  });

  it('a network failure shows the error state', () => {
    cy.intercept({ method: 'GET', pathname: '/api/prices' }, { forceNetworkError: true });

    pricesPage.visit('2026-01-15');

    pricesPage.error().should('be.visible');
    pricesPage.errorMessage().should('contain.text', 'Could not load prices.');
  });

  it('a day without published prices shows the empty state', () => {
    pricesPage.visit('2026-01-17'); // no fixture -> 404

    pricesPage.empty().should('be.visible');
    pricesPage.results().should('not.be.visible');
    pricesPage.error().should('not.be.visible');
  });
});
