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
});
