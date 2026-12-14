import { mockPrices } from '../support/api';
import { pricesPage, hoursOf } from '../pages/pricesPage';

// Fixture prices are hand-picked so every expected value below can be checked with a calculator:
// EUR/MWh / 1000 * 1.21 (VAT), rounded to 4 decimals.
describe('Price table', () => {
  beforeEach(() => mockPrices());

  it('shows one row per hour with VAT-inclusive prices and a summary', () => {
    pricesPage.open('2026-01-15');

    pricesPage.price('04:00').should('have.text', '0.0548'); // 45.30 EUR/MWh
    pricesPage.price('18:00').should('have.text', '0.2545'); // 210.35 EUR/MWh
    pricesPage.summary.min().should('have.text', '0.0548 at 04:00');
    pricesPage.summary.max().should('have.text', '0.2545 at 18:00');
    pricesPage.summary.avg().should('have.text', '0.1336');
  });

  it('marks the cheapest window and recalculates it for another length', () => {
    pricesPage.open('2026-01-15');

    pricesPage.summary.window().should('have.text', '03:00–06:00, avg 0.0593');
    pricesPage.windowRows().should(($rows) => {
      expect(hoursOf($rows)).to.deep.equal(['03:00', '04:00', '05:00']);
    });

    pricesPage.windowSelect().select('1');
    pricesPage.summary.window().should('have.text', '04:00–05:00, avg 0.0548');
    pricesPage.windowRows().should('have.length', 1);
  });

  it('handles negative prices', () => {
    pricesPage.open('2026-01-16');

    pricesPage.price('03:00').should('have.text', '-0.0058');
    pricesPage.summary.min().should('have.text', '-0.0058 at 03:00');
    pricesPage.summary.window().should('have.text', '02:00–05:00, avg -0.0026');
    pricesPage.row('03:00').should('have.attr', 'data-cheap', 'true');
  });

  it('renders a 23-hour day when clocks go forward', () => {
    pricesPage.open('2026-03-29', 23);

    pricesPage.row('02:00').should('contain.text', '02:00–04:00');
    pricesPage.row('03:00').should('not.exist');
  });
});
