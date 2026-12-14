// Cypress commands are queued, not awaited, so the page object returns chainables
// instead of being an async class like its Playwright twin.
export const pricesPage = {
  visit(date?: string) {
    cy.visit(date ? `/?date=${date}` : '/');
  },

  /** Opens a day and waits until its prices are on screen. */
  open(date: string, expectedRows = 24) {
    this.visit(date);
    this.currentDate().should('have.text', date);
    this.rows().should('have.length', expectedRows);
  },

  currentDate: () => cy.getByTestId('current-date'),
  prevDay: () => cy.getByTestId('prev-day'),
  nextDay: () => cy.getByTestId('next-day'),
  vatToggle: () => cy.getByTestId('vat-toggle'),
  threshold: () => cy.getByTestId('threshold-input'),
  windowSelect: () => cy.getByTestId('window-select'),
  rows: () => cy.getByTestId('price-row'),
  cheapRows: () => cy.get('[data-testid="price-row"][data-cheap="true"]'),
  windowRows: () => cy.get('[data-testid="price-row"][data-window="true"]'),
  currentHourRow: () => cy.get('[data-testid="price-row"][aria-current="time"]'),
  row: (hour: string) => cy.get(`[data-testid="price-row"][data-hour="${hour}"]`),
  price: (hour: string) => cy.get(`[data-testid="price-row"][data-hour="${hour}"] [data-testid="price-value"]`),
  loading: () => cy.getByTestId('loading'),
  error: () => cy.getByTestId('error'),
  errorMessage: () => cy.getByTestId('error-message'),
  retry: () => cy.getByTestId('retry'),
  empty: () => cy.getByTestId('empty'),
  results: () => cy.getByTestId('results'),
  summary: {
    min: () => cy.getByTestId('summary-min'),
    max: () => cy.getByTestId('summary-max'),
    avg: () => cy.getByTestId('summary-avg'),
    window: () => cy.getByTestId('summary-window'),
    cheapCount: () => cy.getByTestId('summary-cheap-count'),
  },
};

/** Hours (data-hour) of the matched rows, in table order. */
export const hoursOf = ($rows: JQuery<HTMLElement>) => Cypress._.map($rows, (el) => el.dataset.hour);
