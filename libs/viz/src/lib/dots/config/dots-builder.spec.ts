import { schemeTableau10 } from 'd3';
import { getVisualValue } from '../../data-dimensions/visual-value';
import { VicDotsConfigBuilder } from './dots-builder';

type Datum = { date: Date; value: number; name: string };

const data: Datum[] = [
  { date: new Date('2020-01-01'), value: 1, name: 'a' },
  { date: new Date('2020-01-02'), value: 2, name: 'b' },
];

describe('VicDotsConfigBuilder', () => {
  let builder: VicDotsConfigBuilder<Datum>;

  beforeEach(() => {
    builder = new VicDotsConfigBuilder<Datum>().data(data);
  });

  describe('x and y dimension types', () => {
    const dimensionTypes = ['date', 'quantitative', 'ordinal'] as const;
    const setX = {
      date: () => builder.xDate((x) => x.valueAccessor((d) => d.date)),
      quantitative: () =>
        builder.xQuantitative((x) => x.valueAccessor((d) => d.value)),
      ordinal: () => builder.xOrdinal((x) => x.valueAccessor((d) => d.name)),
    };
    const setY = {
      date: () => builder.yDate((y) => y.valueAccessor((d) => d.date)),
      quantitative: () =>
        builder.yQuantitative((y) => y.valueAccessor((d) => d.value)),
      ordinal: () => builder.yOrdinal((y) => y.valueAccessor((d) => d.name)),
    };
    dimensionTypes.forEach((x) => {
      dimensionTypes.forEach((y) => {
        it(`builds a config with ${x} x and ${y} y`, () => {
          setX[x]();
          setY[y]();
          const config = builder.getConfig();
          expect(config.x.kind).toBe(x);
          expect(config.y.kind).toBe(y);
        });
      });
    });
  });

  describe('xOrdinal(null)', () => {
    beforeEach(() => {
      builder.yQuantitative((y) => y.valueAccessor((d) => d.value));
    });
    it('unsets the ordinal x dimension', () => {
      builder
        .xOrdinal((x) => x.valueAccessor((d) => d.name))
        .xOrdinal(null)
        .xQuantitative((x) => x.valueAccessor((d) => d.value));
      expect(builder.getConfig().x.kind).toBe('quantitative');
    });
    it('does not unset the date x dimension', () => {
      builder.xDate((x) => x.valueAccessor((d) => d.date)).xOrdinal(null);
      expect(builder.getConfig().x.kind).toBe('date');
    });
  });

  describe('more than one fill or radius method', () => {
    beforeEach(() => {
      builder
        .xQuantitative((x) => x.valueAccessor((d) => d.value))
        .yQuantitative((y) => y.valueAccessor((d) => d.value));
    });
    it('throws with the number of fill methods that are called', () => {
      builder
        .fill('red')
        .fillQuantitative((fill) => fill.valueAccessor((d) => d.value));
      expect(() => builder.getConfig()).toThrowError(
        'Dots Builder: Only one fill method can be called with a truthy value. Currently 2 are called.'
      );
    });
    it('throws with the number of radius methods that are called', () => {
      builder
        .radius(2)
        .radiusQuantitative((radius) => radius.valueAccessor((d) => d.value));
      expect(() => builder.getConfig()).toThrowError(
        'Dots Builder: Only one radius method can be called with a truthy value. Currently 2 are called.'
      );
    });
  });

  describe('a builder that has built a config with the default fill and radius', () => {
    beforeEach(() => {
      builder
        .xQuantitative((x) => x.valueAccessor((d) => d.value))
        .yQuantitative((y) => y.valueAccessor((d) => d.value))
        .getConfig();
    });
    it('can be given a fill and a radius', () => {
      const { fill, radius } = builder.fill('red').radius(5).getConfig();
      expect(getVisualValue(fill, 0)).toBe('red');
      expect(getVisualValue(radius, 0)).toBe(5);
    });
    it('can be given a quantitative fill and radius', () => {
      const { fill, radius } = builder
        .fillQuantitative((fill) =>
          fill.valueAccessor((d) => d.value).range(['white', 'red'])
        )
        .radiusQuantitative((radius) =>
          radius.valueAccessor((d) => d.value).range([1, 9])
        )
        .getConfig();
      expect(fill.kind).toBe('quantitative');
      expect(radius.kind).toBe('quantitative');
    });
  });

  describe('radiusCategorical', () => {
    beforeEach(() => {
      builder
        .xQuantitative((x) => x.valueAccessor((d) => d.value))
        .yQuantitative((y) => y.valueAccessor((d) => d.value));
    });
    it('throws if neither a range nor a scale is provided', () => {
      builder.radiusCategorical((radius) =>
        radius.valueAccessor((d) => d.name)
      );
      expect(() => builder.getConfig()).toThrowError(
        'Dots Radius Dimension: Either a range or a scale must be provided.'
      );
    });
    it('throws if the range is set to null', () => {
      builder.radiusCategorical((radius) =>
        radius
          .valueAccessor((d) => d.name)
          .range([1, 2])
          .range(null)
      );
      expect(() => builder.getConfig()).toThrowError(
        'Dots Radius Dimension: Either a range or a scale must be provided.'
      );
    });
    it('uses the range if one is provided', () => {
      builder.radiusCategorical((radius) =>
        radius.valueAccessor((d) => d.name).range([3, 6])
      );
      const { spec, radius } = builder.getConfig();
      expect(spec.radius.range).toEqual([3, 6]);
      expect([0, 1].map((i) => getVisualValue(radius, i))).toEqual([3, 6]);
    });
    it('uses the scale if one is provided', () => {
      builder.radiusCategorical((radius) =>
        radius.valueAccessor((d) => d.name).scale(() => 4)
      );
      expect(() => builder.getConfig()).not.toThrow();
    });
  });

  describe('fill and radius values of a dot', () => {
    beforeEach(() => {
      builder
        .xQuantitative((x) => x.valueAccessor((d) => d.value))
        .yQuantitative((y) => y.valueAccessor((d) => d.value));
    });
    function getFills(): (string | undefined)[] {
      const { fill } = builder.getConfig();
      return [0, 1].map((i) => getVisualValue(fill, i));
    }
    function getRadii(): (number | undefined)[] {
      const { radius } = builder.getConfig();
      return [0, 1].map((i) => getVisualValue(radius, i));
    }
    it('are the same for every dot by default', () => {
      expect(getFills()).toEqual([schemeTableau10[0], schemeTableau10[0]]);
      expect(getRadii()).toEqual([2, 2]);
    });
    it('are the values given to fill and radius', () => {
      builder.fill('red').radius(5);
      expect(getFills()).toEqual(['red', 'red']);
      expect(getRadii()).toEqual([5, 5]);
    });
    it('use schemeTableau10 for a categorical fill without a range', () => {
      builder.fillCategorical((fill) => fill.valueAccessor((d) => d.name));
      expect(getFills()).toEqual([schemeTableau10[0], schemeTableau10[1]]);
    });
    it('do not need an accessor if categorical', () => {
      builder
        .fillCategorical((fill) => fill.range(['red', 'blue']))
        .radiusCategorical((radius) => radius.range([3, 6]));
      expect(getFills()).toEqual(['red', 'red']);
      expect(getRadii()).toEqual([3, 3]);
    });
  });

  it('cannot be built without the valueAccessor of an ordinal position', () => {
    builder
      .xOrdinal(() => undefined)
      .yQuantitative((y) => y.valueAccessor((d) => d.value));
    expect(() => builder.getConfig()).toThrowError(
      /^Dots X Dimension: valueAccessor is required/
    );
  });
});
