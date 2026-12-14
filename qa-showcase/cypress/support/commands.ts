import type { AxeResults, ImpactValue } from 'axe-core';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** `cy.get('[data-testid="…"]')` */
      getByTestId(testId: string): Chainable<JQuery<HTMLElement>>;
      /** Runs axe-core in the app window and fails on serious or critical violations. */
      checkA11y(): Chainable<void>;
    }
  }
}

Cypress.Commands.add('getByTestId', (testId: string) => cy.get(`[data-testid="${testId}"]`));

const BLOCKING: ImpactValue[] = ['serious', 'critical'];

// A few lines instead of the cypress-axe plugin, which does not list Cypress 16 as a peer yet.
Cypress.Commands.add('checkA11y', () => {
  cy.readFile('node_modules/axe-core/axe.min.js', { log: false }).then((source: string) => {
    cy.window({ log: false })
      .then((win) => {
        win.eval(source);
        const axe = (win as unknown as { axe: { run: (ctx: Document, opts: object) => Promise<AxeResults> } }).axe;
        return axe.run(win.document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } });
      })
      .then((results) => {
        const blocking = results.violations.filter((v) => v.impact && BLOCKING.includes(v.impact));
        expect(blocking.map((v) => `${v.id}: ${v.help}`)).to.deep.equal([]);
      });
  });
});

export {};
