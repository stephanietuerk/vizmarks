import { cy, expect } from 'local-cypress';

/**
 * Waits until the chart has axis ticks and every tick has its text.
 *
 * D3 creates the ticks when an axis is drawn, but sets their text, positions and wrapping in a
 *  transition, which runs at the browser's next frame even when its duration is 0. That frame
 *  comes late when the browser draws slowly, so a fixed wait can end before it.
 */
export function waitForAxisTicks(): void {
  cy.get('.tick text').should(($texts) => {
    // Cypress does not check that elements exist when `should` has a callback
    expect($texts, 'text elements of ticks').to.have.length.greaterThan(0);
    $texts.each((i, text) => {
      expect(text.textContent, `text of tick ${i}`).not.to.equal('');
    });
  });
}
