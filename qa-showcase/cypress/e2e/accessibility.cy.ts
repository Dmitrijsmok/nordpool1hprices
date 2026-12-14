import { mockPrices } from '../support/api';
import { pricesPage } from '../pages/pricesPage';

describe('Accessibility', () => {
  beforeEach(() => mockPrices());

  it('loaded page has no serious or critical axe violations', () => {
    pricesPage.open('2026-01-15');
    cy.checkA11y();
  });

  it('controls are reachable and usable from the keyboard', () => {
    pricesPage.open('2026-01-15');

    pricesPage.vatToggle().focus();
    cy.press(Cypress.Keyboard.Keys.SPACE); // native key events, not a synthetic click

    pricesPage.vatToggle().should('not.be.checked');
    pricesPage.price('04:00').should('have.text', '0.0453');
  });
});
