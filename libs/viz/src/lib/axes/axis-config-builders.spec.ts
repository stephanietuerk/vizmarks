import { TickWrapBuilder } from './ticks/tick-wrap/tick-wrap-builder';
import { VicXCategoricalAxisConfigBuilder } from './x-categorical/x-categorical-axis-builder';
import { VicXQuantitativeAxisConfigBuilder } from './x-quantitative/x-quantitative-axis-builder';
import { VicYCategoricalAxisConfigBuilder } from './y-categorical/y-categorical-axis-builder';
import { VicYQuantitativeAxisConfigBuilder } from './y-quantitative-axis/y-quantitative-axis-builder';

describe('the axis config builders', () => {
  describe('ticks(null)', () => {
    it('restores the default ticks on the x categorical builder', () => {
      const defaults =
        new VicXCategoricalAxisConfigBuilder<string>().getConfig();
      const config = new VicXCategoricalAxisConfigBuilder<string>()
        .ticks((t) => t.format((d) => d.toUpperCase()).sizeOuter(6))
        .ticks(null)
        .getConfig();
      expect(config.ticks).toEqual(defaults.ticks);
    });

    it('restores the default ticks on the y categorical builder', () => {
      const defaults =
        new VicYCategoricalAxisConfigBuilder<string>().getConfig();
      const config = new VicYCategoricalAxisConfigBuilder<string>()
        .ticks((t) => t.format((d) => d.toUpperCase()).sizeOuter(6))
        .ticks(null)
        .getConfig();
      expect(config.ticks).toEqual(defaults.ticks);
    });

    it('restores the default ticks on the x quantitative builder', () => {
      const defaults =
        new VicXQuantitativeAxisConfigBuilder<number>().getConfig();
      const config = new VicXQuantitativeAxisConfigBuilder<number>()
        .ticks((t) => t.format('.0f').count(3).spacing(80))
        .ticks(null)
        .getConfig();
      expect(config.ticks).toEqual(defaults.ticks);
    });

    it('restores the default ticks on the y quantitative builder', () => {
      const defaults =
        new VicYQuantitativeAxisConfigBuilder<number>().getConfig();
      const config = new VicYQuantitativeAxisConfigBuilder<number>()
        .ticks((t) => t.format('.0f').count(3).spacing(80))
        .ticks(null)
        .getConfig();
      expect(config.ticks).toEqual(defaults.ticks);
    });
  });

  describe('tick wrap lineHeight(null)', () => {
    it('restores the default line height of 1.1', () => {
      const wrap = new TickWrapBuilder()
        .lineHeight(2)
        .lineHeight(null)
        ._build('x');
      expect(wrap.lineHeight).toBe(1.1);
    });
  });
});
