import { NumberValue } from '../../core/types/values';
import { VicGroupedBarsConfigBuilder } from '../../grouped-bars/config/grouped-bars-builder';
import { VicStackedBarsConfigBuilder } from '../../stacked-bars/config/stacked-bars-builder';
import { VicBarsConfigBuilder } from './bars-builder';
import {
  HORIZONTAL_BARS_DIMENSIONS,
  VERTICAL_BARS_DIMENSIONS,
} from './bars-dimensions';
import { getBarsValueIndices } from './resolve-bars';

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
    ordinalDomain?: string[];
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
              .domain(options.ordinalDomain ?? null)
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
    expect(getBuilder().build().layout).toEqual({ kind: 'simple' });
  });

  it('holds the values of each dimension', () => {
    const config = getBuilder().color((c) =>
      c.valueAccessor((d) => d.state[0])
    );
    const { ordinal, quantitative, color } = config.build();
    expect(ordinal.values).toEqual(['AL', 'AK', 'AZ', 'CA', 'CO', 'CO']);
    expect(quantitative.values).toEqual([1, 2, 3, 4, 5, 6]);
    expect(color.values).toEqual(['A', 'A', 'A', 'C', 'C', 'C']);
  });

  it('reverses the ordinal domain if bars are horizontal', () => {
    const config = getBuilder('horizontal').build();
    expect(config.dimensions).toEqual(HORIZONTAL_BARS_DIMENSIONS);
    expect(config.ordinal.domain).toEqual(['CO', 'CA', 'AZ', 'AK', 'AL']);
  });

  it('keeps the order of the ordinal domain if bars are vertical', () => {
    const config = getBuilder('vertical').build();
    expect(config.dimensions).toEqual(VERTICAL_BARS_DIMENSIONS);
    expect(config.ordinal.domain).toEqual(['AL', 'AK', 'AZ', 'CA', 'CO']);
  });

  it('takes the quantitative domain from the values', () => {
    expect(getBuilder().build().quantitative.domain).toEqual([0, 6]);
  });

  it('has a quantitative domain of [0, 0] if there are no numeric values and zero is not included', () => {
    [[], [{ state: 'AL', value: null }]].forEach((data) => {
      const config = getBuilder('horizontal', {
        data,
        includeZeroInDomain: false,
      }).build();
      expect(config.quantitative.domain).toEqual([0, 0]);
    });
  });

  describe('valueIndices', () => {
    it('holds the first index of each ordinal value', () => {
      expect(getBarsValueIndices(getBuilder().build(), undefined)).toEqual([
        0, 1, 2, 3, 4,
      ]);
    });
    it('leaves out ordinal values that are not in the domain set by the user', () => {
      const config = getBuilder('horizontal', {
        ordinalDomain: ['AL', 'AZ', 'CA'],
      }).build();
      expect(getBarsValueIndices(config, undefined)).toEqual([0, 2, 3]);
    });
  });

  it('says whether any value is negative', () => {
    const hasNegativeValues = (values: NumberValue[]) =>
      getBuilder('horizontal', {
        data: values.map((value, i) => ({ value, state: `${i}` })),
      }).build().hasNegativeValues;
    expect(hasNegativeValues([1, 2, 0, null, undefined])).toBeFalse();
    expect(hasNegativeValues([1, 2, -3, null])).toBeTrue();
  });

  it('uses the ordinal value as the key of a bar', () => {
    expect(getBuilder().build().barKey(1)).toBe('AK');
  });

  it('holds the spec that the user built', () => {
    const { spec } = getBuilder()
      .datumClass('my-class')
      .mixBlendMode('multiply')
      .labels((labels) => labels.offset(9))
      .backgrounds((backgrounds) => backgrounds.color('pink'))
      .build();
    expect(spec.data).toBe(data);
    expect(spec.marksClass).toBe('vic-bars');
    expect(spec.mixBlendMode).toBe('multiply');
    expect(spec.datumClass(data[0], 0)).toBe('my-class');
    expect(spec.labels?.offset).toBe(9);
    expect(spec.backgrounds).toEqual({ color: 'pink', events: false });
    expect(spec.ordinal.valueAccessor(data[0], 0)).toBe('AL');
  });

  it('is not changed by later calls to the builder', () => {
    const builder = getBuilder();
    const config = builder.build();
    builder.data(data.slice(0, 1)).mixBlendMode('multiply');
    const nextConfig = builder.build();
    expect(nextConfig).not.toBe(config);
    expect(getBarsValueIndices(nextConfig, undefined)).toEqual([0]);
    expect(getBarsValueIndices(config, undefined)).toEqual([0, 1, 2, 3, 4]);
    expect(config.spec.mixBlendMode).toBe('normal');
  });

  it('cannot be built without an ordinal valueAccessor', () => {
    const builder = new VicBarsConfigBuilder<Datum, string>()
      .data(data)
      .horizontal((bars) =>
        bars.x((x) => x.valueAccessor((d) => d.value)).y(() => undefined)
      );
    expect(() => builder.build()).toThrowError(
      /^Y Dimension: valueAccessor is required/
    );
  });
});

describe('getBarsValueIndices()', () => {
  it('returns the first index of each ordinal value in all the data if the chart has no value', () => {
    expect(getBarsValueIndices(getBuilder().build(), undefined)).toEqual([
      0, 1, 2, 3, 4,
    ]);
  });

  it('gives one bar to equal Date ordinal values that are different objects', () => {
    const config = new VicBarsConfigBuilder<
      { value: number; day: number },
      Date
    >()
      .data([
        { value: 1, day: 1 },
        { value: 2, day: 1 },
        { value: 3, day: 2 },
      ])
      .vertical((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => new Date(d.day)))
          .y((y) => y.valueAccessor((d) => d.value))
      )
      .build();
    expect(getBarsValueIndices(config, undefined)).toEqual([0, 2]);
  });

  it('returns indices from all the data whatever the value, for a config with no multiples dimension', () => {
    const config = getBuilder().build();
    expect(getBarsValueIndices(config, 'AL')).toEqual(
      getBarsValueIndices(config, undefined)
    );
  });
});

describe('simple bars with a multiples dimension', () => {
  type FieldDatum = {
    value: number;
    state: string;
    field: string;
    period: Date;
  };

  const fieldData: FieldDatum[] = [
    { value: 1, state: 'AL', field: 'p', period: new Date(0) },
    { value: 2, state: 'AK', field: 'q', period: new Date(1) },
    { value: 3, state: 'AL', field: 'q', period: new Date(1) },
    { value: -40, state: 'CA', field: 'r', period: new Date(2) },
    { value: 5, state: 'AK', field: 'p', period: new Date(0) },
    { value: 6, state: 'AL', field: 'p', period: new Date(0) },
  ];

  function getFieldBuilder(): VicBarsConfigBuilder<FieldDatum, string> {
    return new VicBarsConfigBuilder<FieldDatum, string>()
      .data(fieldData)
      .vertical((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => d.state))
          .y((y) => y.valueAccessor((d) => d.value).includeZeroInDomain(false))
      )
      .color((color) => color.valueAccessor((d) => d.field));
  }

  describe('the builder', () => {
    it('resolves the multiples dimension onto the config', () => {
      const { multiples } = getFieldBuilder()
        .multiples((m) => m.valueAccessor((d) => d.field))
        .build();
      expect(multiples?.domain).toEqual(['p', 'q', 'r']);
    });

    it('has no multiples dimension if multiples is not called', () => {
      expect(getFieldBuilder().build().multiples).toBeUndefined();
    });

    it('has no multiples dimension if multiples is reset with null', () => {
      const config = getFieldBuilder()
        .multiples((m) => m.valueAccessor((d) => d.field))
        .multiples(null)
        .build();
      expect(config.multiples).toBeUndefined();
      expect(config.spec.multiples).toBeUndefined();
    });

    it('requires a valueAccessor for the multiples dimension', () => {
      expect(() =>
        getFieldBuilder()
          .multiples(() => undefined)
          .build()
      ).toThrowError(/^Multiples Dimension: valueAccessor is required/);
    });
  });

  describe('the datums of one chart', () => {
    const config = getFieldBuilder()
      .multiples((m) => m.valueAccessor((d) => d.field))
      .build();

    it('are the first datum of each ordinal value among the datums of the chart', () => {
      expect(getBarsValueIndices(config, 'p')).toEqual([0, 4]);
      expect(getBarsValueIndices(config, 'q')).toEqual([1, 2]);
      expect(getBarsValueIndices(config, 'r')).toEqual([3]);
    });

    it('are none for a chart with no value', () => {
      expect(getBarsValueIndices(config, undefined)).toEqual([]);
    });

    it('are none for a value that is not in the multiples domain', () => {
      expect(getBarsValueIndices(config, 'z')).toEqual([]);
    });

    it('are none for a value in a user-set multiples domain that no datum has', () => {
      const withDomain = getFieldBuilder()
        .multiples((m) => m.valueAccessor((d) => d.field).domain(['p', 'x']))
        .build();
      expect(getBarsValueIndices(withDomain, 'x')).toEqual([]);
    });

    it('compare Date values by time', () => {
      const dateConfig = getFieldBuilder()
        .multiples((m) => m.valueAccessor((d) => d.period))
        .build();
      expect(getBarsValueIndices(dateConfig, new Date(1))).toEqual([1, 2]);
    });
  });

  describe('domains', () => {
    it('come from all of the data if the user sets no multiples domain', () => {
      const config = getFieldBuilder()
        .multiples((m) => m.valueAccessor((d) => d.field))
        .build();
      expect(config.ordinal.domain).toEqual(['AL', 'AK', 'CA']);
      expect(config.quantitative.domain).toEqual([-40, 6]);
      expect(config.color.domain).toEqual(['p', 'q', 'r']);
      expect(config.hasNegativeValues).toBeTrue();
    });

    it('come from the datums whose multiples value is in a restricted multiples domain', () => {
      const config = getFieldBuilder()
        .multiples((m) => m.valueAccessor((d) => d.field).domain(['p', 'q']))
        .build();
      expect(config.ordinal.domain).toEqual(['AL', 'AK']);
      expect(config.quantitative.domain).toEqual([1, 6]);
      expect(config.color.domain).toEqual(['p', 'q']);
      expect(config.hasNegativeValues).toBeFalse();
      expect(config.ordinal.values.length).toBe(fieldData.length);
      expect(config.quantitative.values.length).toBe(fieldData.length);
    });
  });
});

describe('stacked bars', () => {
  it('do not offer a multiples dimension', () => {
    const stacked = new VicStackedBarsConfigBuilder<Datum, string>();
    // @ts-expect-error Stacked bars do not draw the datums of one chart.
    expect(stacked.multiples).toBeUndefined();
    // Not called: the check is that the call does not compile.
    const buildWithMultiples = () =>
      stacked
        // @ts-expect-error A stacked config cannot be built with a multiples dimension.
        .multiples(null)
        .build();
    expect(buildWithMultiples).toBeDefined();
  });

  it('draw all of their data whatever the chart value', () => {
    const config = new VicStackedBarsConfigBuilder<Datum, string>()
      .data(data)
      .vertical((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => d.state))
          .y((y) => y.valueAccessor((d) => d.value))
      )
      .build();
    expect(config.multiples).toBeUndefined();
    expect(getBarsValueIndices(config, 'AL')).toEqual(
      getBarsValueIndices(config, undefined)
    );
  });
});

describe('grouped bars with a multiples dimension', () => {
  type FieldDatum = {
    value: number;
    state: string;
    party: string;
    field: string;
  };

  const fieldData: FieldDatum[] = [
    { value: 1, state: 'AL', party: 'x', field: 'p' },
    { value: 2, state: 'AL', party: 'y', field: 'p' },
    { value: 3, state: 'AK', party: 'x', field: 'q' },
    { value: -40, state: 'CA', party: 'z', field: 'r' },
    { value: 5, state: 'AK', party: 'y', field: 'p' },
    { value: 6, state: 'AL', party: 'x', field: 'q' },
  ];

  function getFieldBuilder(): VicGroupedBarsConfigBuilder<FieldDatum, string> {
    return new VicGroupedBarsConfigBuilder<FieldDatum, string>()
      .data(fieldData)
      .vertical((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => d.state))
          .y((y) => y.valueAccessor((d) => d.value).includeZeroInDomain(false))
      )
      .color((color) => color.valueAccessor((d) => d.party));
  }

  describe('the builder', () => {
    it('resolves the multiples dimension onto the config', () => {
      const { multiples } = getFieldBuilder()
        .multiples((m) => m.valueAccessor((d) => d.field))
        .build();
      expect(multiples?.domain).toEqual(['p', 'q', 'r']);
    });

    it('has no multiples dimension if multiples is not called', () => {
      expect(getFieldBuilder().build().multiples).toBeUndefined();
    });

    it('has no multiples dimension if multiples is reset with null', () => {
      const config = getFieldBuilder()
        .multiples((m) => m.valueAccessor((d) => d.field))
        .multiples(null)
        .build();
      expect(config.multiples).toBeUndefined();
      expect(config.spec.multiples).toBeUndefined();
    });

    it('requires a valueAccessor for the multiples dimension', () => {
      expect(() =>
        getFieldBuilder()
          .multiples(() => undefined)
          .build()
      ).toThrowError(/^Multiples Dimension: valueAccessor is required/);
    });
  });

  describe('the datums of one chart', () => {
    const config = getFieldBuilder()
      .multiples((m) => m.valueAccessor((d) => d.field))
      .build();

    it('are every datum of the chart whose ordinal value and category are in their domains', () => {
      expect(getBarsValueIndices(config, 'p')).toEqual([0, 1, 4]);
      expect(getBarsValueIndices(config, 'q')).toEqual([2, 5]);
      expect(getBarsValueIndices(config, 'r')).toEqual([3]);
    });

    it('leave out a datum of the chart whose category is not in the color domain', () => {
      const withColorDomain = getFieldBuilder()
        .color((color) => color.valueAccessor((d) => d.party).domain(['x']))
        .multiples((m) => m.valueAccessor((d) => d.field))
        .build();
      expect(getBarsValueIndices(withColorDomain, 'p')).toEqual([0]);
    });

    it('are none for a chart with no value, or a value that is not in the multiples domain', () => {
      expect(getBarsValueIndices(config, undefined)).toEqual([]);
      expect(getBarsValueIndices(config, 'z')).toEqual([]);
    });
  });

  describe('domains', () => {
    it('come from all of the data if the user sets no multiples domain', () => {
      const config = getFieldBuilder()
        .multiples((m) => m.valueAccessor((d) => d.field))
        .build();
      expect(config.ordinal.domain).toEqual(['AL', 'AK', 'CA']);
      expect(config.quantitative.domain).toEqual([-40, 6]);
      expect(config.color.domain).toEqual(['x', 'y', 'z']);
      expect(config.layout.groups).toEqual(['x', 'y', 'z']);
    });

    it('come from the datums whose multiples value is in a restricted multiples domain', () => {
      const config = getFieldBuilder()
        .multiples((m) => m.valueAccessor((d) => d.field).domain(['p', 'q']))
        .build();
      expect(config.ordinal.domain).toEqual(['AL', 'AK']);
      expect(config.quantitative.domain).toEqual([1, 6]);
      expect(config.color.domain).toEqual(['x', 'y']);
      expect(config.layout.groups).toEqual(['x', 'y']);
      expect(config.hasNegativeValues).toBeFalse();
      expect(config.quantitative.values.length).toBe(fieldData.length);
    });
  });
});
