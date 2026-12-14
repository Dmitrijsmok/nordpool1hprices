import { holdPrices, mockPrices } from '../support/api';
import { pricesPage } from '../pages/pricesPage';

// 14:30 local time. Spec code runs inside the browser, so a local Date is already in the app's time zone.
const NOW = new Date(2026, 0, 15, 14, 30).getTime();

describe('Day navigation', () => {
  beforeEach(() => mockPrices());

  it('next and previous load the matching day and keep the URL in sync', () => {
    pricesPage.open('2026-01-15');
    cy.wait('@prices');

    pricesPage.nextDay().click();
    cy.wait('@prices').its('request.query.date').should('eq', '2026-01-16');
    pricesPage.currentDate().should('have.text', '2026-01-16');
    pricesPage.price('03:00').should('have.text', '-0.0058');
    cy.location('search').should('match', /[?&]date=2026-01-16\b/);

    pricesPage.prevDay().click();
    pricesPage.currentDate().should('have.text', '2026-01-15');
    pricesPage.price('03:00').should('have.text', '0.0590');
  });

  it('defaults to today and highlights the current hour', () => {
    cy.clock(NOW, ['Date']); // freeze Date only; timers keep running
    pricesPage.visit();

    pricesPage.currentDate().should('have.text', '2026-01-15');
    pricesPage.currentHourRow().should('have.length', 1).and('have.attr', 'data-hour', '14:00');
  });

  it('does not go past tomorrow (day-ahead prices)', () => {
    cy.clock(NOW, ['Date']);

    pricesPage.open('2026-01-16');
    pricesPage.nextDay().should('be.disabled');

    pricesPage.prevDay().click();
    pricesPage.nextDay().should('be.enabled');
    pricesPage.currentHourRow().should('have.length', 1);
  });

  it('an invalid date in the URL falls back to today', () => {
    cy.clock(NOW, ['Date']);
    pricesPage.visit('2026-02-30');

    pricesPage.currentDate().should('have.text', '2026-01-15');
    cy.location('search').should('match', /[?&]date=2026-01-15\b/);
  });

  it('a slow response for the previous day never replaces the new day', () => {
    holdPrices('2026-01-15'); // never released: the response stays in flight

    pricesPage.visit('2026-01-15');
    pricesPage.loading().should('be.visible');

    pricesPage.nextDay().click();

    pricesPage.currentDate().should('have.text', '2026-01-16');
    pricesPage.price('03:00').should('have.text', '-0.0058');
    pricesPage.loading().should('not.be.visible');
  });
});
