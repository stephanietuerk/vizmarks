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
    const dimensionTypes = ['date', 'number', 'ordinal'] as const;
    const setX = {
      date: () => builder.xDate((x) => x.valueAccessor((d) => d.date)),
      number: () => builder.xNumeric((x) => x.valueAccessor((d) => d.value)),
      ordinal: () => builder.xOrdinal((x) => x.valueAccessor((d) => d.name)),
    };
    const setY = {
      date: () => builder.yDate((y) => y.valueAccessor((d) => d.date)),
      number: () => builder.yNumeric((y) => y.valueAccessor((d) => d.value)),
      ordinal: () => builder.yOrdinal((y) => y.valueAccessor((d) => d.name)),
    };
    dimensionTypes.forEach((x) => {
      dimensionTypes.forEach((y) => {
        it(`builds a config with ${x} x and ${y} y`, () => {
          setX[x]();
          setY[y]();
          const config = builder.getConfig();
          expect(config.x.dimensionType).toBe(x);
          expect(config.y.dimensionType).toBe(y);
        });
      });
    });
  });

  describe('xOrdinal(null)', () => {
    beforeEach(() => {
      builder.yNumeric((y) => y.valueAccessor((d) => d.value));
    });
    it('unsets the ordinal x dimension', () => {
      builder
        .xOrdinal((x) => x.valueAccessor((d) => d.name))
        .xOrdinal(null)
        .xNumeric((x) => x.valueAccessor((d) => d.value));
      expect(builder.getConfig().x.dimensionType).toBe('number');
    });
    it('does not unset the date x dimension', () => {
      builder.xDate((x) => x.valueAccessor((d) => d.date)).xOrdinal(null);
      expect(builder.getConfig().x.dimensionType).toBe('date');
    });
  });

  describe('more than one fill or radius method', () => {
    beforeEach(() => {
      builder
        .xNumeric((x) => x.valueAccessor((d) => d.value))
        .yNumeric((y) => y.valueAccessor((d) => d.value));
    });
    it('throws with the number of fill methods that are called', () => {
      builder
        .fill('red')
        .fillNumeric((fill) => fill.valueAccessor((d) => d.value));
      expect(() => builder.getConfig()).toThrowError(
        'Dots Builder: Only one fill method can be called with a truthy value. Currently 2 are called.'
      );
    });
    it('throws with the number of radius methods that are called', () => {
      builder
        .radius(2)
        .radiusNumeric((radius) => radius.valueAccessor((d) => d.value));
      expect(() => builder.getConfig()).toThrowError(
        'Dots Builder: Only one radius method can be called with a truthy value. Currently 2 are called.'
      );
    });
  });

  describe('radiusCategorical', () => {
    beforeEach(() => {
      builder
        .xNumeric((x) => x.valueAccessor((d) => d.value))
        .yNumeric((y) => y.valueAccessor((d) => d.value));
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
      const radius = builder.getConfig().radius;
      expect(radius.range).toEqual([3, 6]);
    });
    it('uses the scale if one is provided', () => {
      builder.radiusCategorical((radius) =>
        radius.valueAccessor((d) => d.name).scale(() => 4)
      );
      expect(() => builder.getConfig()).not.toThrow();
    });
  });
});
