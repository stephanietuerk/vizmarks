import { NumberValue } from '../../core/types/values';
import { VicBarsConfigBuilder } from './bars-builder';
import {
  HORIZONTAL_BARS_DIMENSIONS,
  VERTICAL_BARS_DIMENSIONS,
} from './bars-dimensions';

type Datum = { value: NumberValue; state: string };

const data: Datum[] = [
  { value: 1, state: 'AL' },
  { value: 2, state: 'AK' },
  { value: 3, state: 'AZ' },
  { value: 4, state: 'CA' },
  { value: 5, state: 'CO' },
  { value: 6, state: 'CO' },
];

function getBuilder(
  orientation: 'horizontal' | 'vertical' = 'horizontal',
  options: {
    data?: Datum[];
    categoricalDomain?: string[];
    includeZeroInDomain?: boolean;
  } = {}
): VicBarsConfigBuilder<Datum, string> {
  const builder = new VicBarsConfigBuilder<Datum, string>().data(
    options.data ?? data
  );
  return orientation === 'horizontal'
    ? builder.horizontal((bars) =>
        bars
          .x((x) =>
            x
              .valueAccessor((d) => d.value)
              .includeZeroInDomain(options.includeZeroInDomain ?? true)
          )
          .y((y) =>
            y
              .valueAccessor((d) => d.state)
              .domain(options.categoricalDomain ?? null)
          )
      )
    : builder.vertical((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => d.state))
          .y((y) => y.valueAccessor((d) => d.value))
      );
}

describe('a resolved simple bars config', () => {
  it('has the simple layout', () => {
    expect(getBuilder().getConfig().layout).toEqual({ kind: 'simple' });
  });

  it('holds the values of each dimension', () => {
    const config = getBuilder().color((c) =>
      c.valueAccessor((d) => d.state[0])
    );
    const { categorical, quantitative, color } = config.getConfig();
    expect(categorical.values).toEqual(['AL', 'AK', 'AZ', 'CA', 'CO', 'CO']);
    expect(quantitative.values).toEqual([1, 2, 3, 4, 5, 6]);
    expect(color.values).toEqual(['A', 'A', 'A', 'C', 'C', 'C']);
  });

  it('reverses the categorical domain if bars are horizontal', () => {
    const config = getBuilder('horizontal').getConfig();
    expect(config.dimensions).toEqual(HORIZONTAL_BARS_DIMENSIONS);
    expect(config.categorical.domain).toEqual(['CO', 'CA', 'AZ', 'AK', 'AL']);
  });

  it('keeps the order of the categorical domain if bars are vertical', () => {
    const config = getBuilder('vertical').getConfig();
    expect(config.dimensions).toEqual(VERTICAL_BARS_DIMENSIONS);
    expect(config.categorical.domain).toEqual(['AL', 'AK', 'AZ', 'CA', 'CO']);
  });

  it('takes the quantitative domain from the values', () => {
    expect(getBuilder().getConfig().quantitative.domain).toEqual([0, 6]);
  });

  it('has a quantitative domain of [0, 0] if there are no numeric values and zero is not included', () => {
    [[], [{ state: 'AL', value: null }]].forEach((data) => {
      const config = getBuilder('horizontal', {
        data,
        includeZeroInDomain: false,
      }).getConfig();
      expect(config.quantitative.domain).toEqual([0, 0]);
    });
  });

  describe('valueIndices', () => {
    it('holds the first index of each categorical value', () => {
      expect(getBuilder().getConfig().valueIndices).toEqual([0, 1, 2, 3, 4]);
    });
    it('leaves out categorical values that are not in the domain set by the user', () => {
      const config = getBuilder('horizontal', {
        categoricalDomain: ['AL', 'AZ', 'CA'],
      }).getConfig();
      expect(config.valueIndices).toEqual([0, 2, 3]);
    });
  });

  it('says whether any value is negative', () => {
    const hasNegativeValues = (values: NumberValue[]) =>
      getBuilder('horizontal', {
        data: values.map((value, i) => ({ value, state: `${i}` })),
      }).getConfig().hasNegativeValues;
    expect(hasNegativeValues([1, 2, 0, null, undefined])).toBeFalse();
    expect(hasNegativeValues([1, 2, -3, null])).toBeTrue();
  });

  it('uses the categorical value as the key of a bar', () => {
    expect(getBuilder().getConfig().barKey(1)).toBe('AK');
  });

  it('holds the spec that the user built', () => {
    const { spec } = getBuilder()
      .datumClass('my-class')
      .mixBlendMode('multiply')
      .labels((labels) => labels.offset(9))
      .backgrounds((backgrounds) => backgrounds.color('pink'))
      .getConfig();
    expect(spec.data).toBe(data);
    expect(spec.marksClass).toBe('vic-bars');
    expect(spec.mixBlendMode).toBe('multiply');
    expect(spec.datumClass(data[0], 0)).toBe('my-class');
    expect(spec.labels.offset).toBe(9);
    expect(spec.backgrounds).toEqual({ color: 'pink', events: false });
    expect(spec.categorical.valueAccessor(data[0], 0)).toBe('AL');
  });

  it('is not changed by later calls to the builder', () => {
    const builder = getBuilder();
    const config = builder.getConfig();
    builder.data(data.slice(0, 1)).mixBlendMode('multiply');
    const nextConfig = builder.getConfig();
    expect(nextConfig).not.toBe(config);
    expect(nextConfig.valueIndices).toEqual([0]);
    expect(config.valueIndices).toEqual([0, 1, 2, 3, 4]);
    expect(config.spec.mixBlendMode).toBe('normal');
  });

  it('cannot be built without a categorical valueAccessor', () => {
    const builder = new VicBarsConfigBuilder<Datum, string>()
      .data(data)
      .horizontal((bars) =>
        bars.x((x) => x.valueAccessor((d) => d.value)).y(() => undefined)
      );
    expect(() => builder.getConfig()).toThrowError(
      /^Y Dimension: valueAccessor is required/
    );
  });
});
