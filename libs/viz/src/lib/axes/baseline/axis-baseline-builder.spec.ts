import { AxisBaselineBuilder } from './axis-baseline-builder';

describe('AxisBaselineBuilder', () => {
  const defaultZeroBaseline = { display: true, dasharray: '2, 2' };

  describe('zeroBaseline', () => {
    it('does not change the defaults of builders created afterwards', () => {
      new AxisBaselineBuilder().zeroBaseline({
        display: false,
        dasharray: '9',
      });
      const baseline = new AxisBaselineBuilder()._build('quantitative');
      expect(baseline.zeroBaseline).toEqual(defaultZeroBaseline);
    });

    it('restores the defaults if called with null', () => {
      const baseline = new AxisBaselineBuilder()
        .zeroBaseline({ display: false, dasharray: '9' })
        .zeroBaseline(null)
        ._build('quantitative');
      expect(baseline.zeroBaseline).toEqual(defaultZeroBaseline);
    });

    it('uses the default for a property that is not given', () => {
      const baseline = new AxisBaselineBuilder()
        .zeroBaseline({ dasharray: '9' })
        .zeroBaseline({ display: false })
        ._build('quantitative');
      expect(baseline.zeroBaseline).toEqual({
        display: false,
        dasharray: '2, 2',
      });
    });
  });
});
