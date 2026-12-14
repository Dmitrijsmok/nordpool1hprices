import { pricesPage } from '../pages/pricesPage';

// No mocks here: the real demo server answers. Keeps the mocked suites honest about the API contract.
it('real server: today loads with 24 well-formed prices', () => {
  cy.intercept({ method: 'GET', pathname: '/api/prices' }).as('realPrices'); // spy only, no stub

  pricesPage.visit();

  cy.wait('@realPrices').its('response.statusCode').should('eq', 200);
  cy.getByTestId('demo-note').should('be.visible');
  pricesPage.rows().should('have.length', 24);
  cy.getByTestId('price-value').each(($cell) => {
    expect($cell.text()).to.match(/^-?\d+\.\d{4}$/);
  });
});
