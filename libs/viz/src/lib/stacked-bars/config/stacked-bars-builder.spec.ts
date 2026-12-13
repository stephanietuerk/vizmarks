import { VicStackedBarsConfigBuilder } from './stacked-bars-builder';

describe('VicStackedBarsConfigBuilder', () => {
  it('does not offer labels or backgrounds, which stacked bars do not draw', () => {
    const builder = new VicStackedBarsConfigBuilder();
    expect('labels' in builder).toBe(false);
    expect('backgrounds' in builder).toBe(false);
  });
});
