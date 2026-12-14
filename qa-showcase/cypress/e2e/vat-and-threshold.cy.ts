import { mockPrices } from '../support/api';
import { pricesPage, hoursOf } from '../pages/pricesPage';

describe('VAT and cheap-hour threshold', () => {
  beforeEach(() => {
    mockPrices();
    pricesPage.open('2026-01-15');
  });

  it('VAT toggle switches between gross and net prices', () => {
    pricesPage.vatToggle().should('be.checked'); // default: prices as the consumer pays them

    pricesPage.vatToggle().uncheck();

    pricesPage.price('04:00').should('have.text', '0.0453');
    pricesPage.summary.avg().should('have.text', '0.1104');
  });

  it('threshold marks cheap hours and the count follows VAT', () => {
    // Default threshold 0.08 EUR/kWh, VAT on.
    pricesPage.summary.cheapCount().should('have.text', '4');
    pricesPage.cheapRows().should(($rows) => {
      expect(hoursOf($rows)).to.deep.equal(['02:00', '03:00', '04:00', '05:00']);
    });

    pricesPage.vatToggle().uncheck();
    pricesPage.summary.cheapCount().should('have.text', '6');

    pricesPage.vatToggle().check();
    pricesPage.threshold().clear().type('0.06');
    pricesPage.summary.cheapCount().should('have.text', '2');
    pricesPage.cheapRows().should(($rows) => {
      expect(hoursOf($rows)).to.deep.equal(['03:00', '04:00']);
    });
  });

  it('an empty threshold turns highlighting off', () => {
    pricesPage.threshold().clear();

    pricesPage.summary.cheapCount().should('have.text', '–');
    pricesPage.cheapRows().should('not.exist');
  });

  it('preferences survive a reload', () => {
    pricesPage.vatToggle().uncheck();
    pricesPage.threshold().clear().type('0.06');
    pricesPage.windowSelect().select('2');

    cy.reload();

    pricesPage.vatToggle().should('not.be.checked');
    pricesPage.threshold().should('have.value', '0.06');
    pricesPage.windowSelect().should('have.value', '2');
    pricesPage.summary.window().should('have.text', '03:00–05:00, avg 0.0470');
  });
});
