import { curveBasis, curveLinear } from 'd3';
import { DateValue, NumberValue } from '../../core/types/values';
import { VicLinesConfigBuilder } from './lines-builder';
import {
  getDataFromCategory,
  getLines,
  getLinesMarkerData,
  getLinesValueIndices,
} from './resolve-lines';
import { LinesConfig, LineSeries } from './lines-config';
import { getDefined } from '../../testing/get-defined';

type Datum = {
  date: DateValue;
  year: NumberValue;
  value: NumberValue;
  category: string;
};

function getRow(
  year: NumberValue,
  value: NumberValue,
  category: string
): Datum {
  return {
    year,
    date: year ? new Date(Date.UTC(year, 0, 1)) : null,
    value,
    category,
  };
}

const data: Datum[] = [
  getRow(2020, 1, 'a'),
  getRow(2020, 4, 'b'),
  getRow(2021, 2, 'a'),
  getRow(2021, 5, 'b'),
  getRow(2022, 3, 'a'),
];

/** A builder with everything that is required except the x dimension. */
function getBuilderWithoutX(rows = data): VicLinesConfigBuilder<Datum> {
  return new VicLinesConfigBuilder<Datum>()
    .data(rows)
    .y((y) => y.valueAccessor((d) => d.value))
    .stroke((stroke) =>
      stroke.color((color) => color.valueAccessor((d) => d.category))
    );
}

function getQuantitativeBuilder(rows = data): VicLinesConfigBuilder<Datum> {
  return getBuilderWithoutX(rows).xQuantitative((x) =>
    x.valueAccessor((d) => d.year).includeZeroInDomain(false)
  );
}

function getDateBuilder(rows = data): VicLinesConfigBuilder<Datum> {
  return getBuilderWithoutX(rows).xDate((x) => x.valueAccessor((d) => d.date));
}

/** The indices and the lines of all the data of a config. */
function getDatums(config: LinesConfig<Datum>): {
  valueIndices: number[];
  lines: LineSeries[];
} {
  return {
    valueIndices: getLinesValueIndices(config, undefined),
    lines: getLines(config, undefined),
  };
}

describe('a resolved lines config', () => {
  it('holds the values and domain of a quantitative x dimension', () => {
    const { x } = getQuantitativeBuilder().build();
    expect(x.kind).toBe('quantitative');
    expect(x.values).toEqual([2020, 2020, 2021, 2021, 2022]);
    expect(x.domain).toEqual([2020, 2022]);
  });

  it('holds the values and domain of a date x dimension', () => {
    const { x } = getDateBuilder().build();
    expect(x.kind).toBe('date');
    expect(x.values).toEqual(data.map((d) => d.date));
    expect(x.domain).toEqual([
      getDefined(data[0].date),
      getDefined(data[4].date),
    ]);
  });

  it('holds the values and domains of the y and color dimensions', () => {
    const { y, color } = getQuantitativeBuilder().build();
    expect(y.values).toEqual([1, 4, 2, 5, 3]);
    expect(y.domain).toEqual([0, 5]);
    expect(color.values).toEqual(['a', 'b', 'a', 'b', 'a']);
    expect(color.domain).toEqual(['a', 'b']);
  });

  it('has one line per category, with the indices of its data in data order', () => {
    const { lines, valueIndices } = getDatums(getQuantitativeBuilder().build());
    expect(valueIndices).toEqual([0, 1, 2, 3, 4]);
    expect(lines).toEqual([
      ['a', [0, 2, 4]],
      ['b', [1, 3]],
    ]);
  });

  it('leaves out categories that are not in a color domain set by the user', () => {
    const config = getQuantitativeBuilder()
      .stroke((stroke) =>
        stroke.color((color) =>
          color.valueAccessor((d) => d.category).domain(['b'])
        )
      )
      .build();
    const { lines, valueIndices } = getDatums(config);
    expect(valueIndices).toEqual([1, 3]);
    expect(lines).toEqual([['b', [1, 3]]]);
  });

  it('leaves rows without an x or y value out of lines but not out of valueIndices', () => {
    const rows = [
      getRow(2020, 1, 'a'),
      getRow(null, 2, 'a'),
      getRow(2021, null, 'a'),
      getRow(2021, undefined, 'a'),
      getRow(2022, 3, 'a'),
      getRow(2022, null, 'only missing values'),
    ];
    [getQuantitativeBuilder(rows), getDateBuilder(rows)].forEach((builder) => {
      const { lines, valueIndices } = getDatums(builder.build());
      expect(valueIndices).toEqual([0, 1, 2, 3, 4, 5]);
      expect(lines).toEqual([['a', [0, 4]]]);
    });
  });

  it('leaves rows whose x or y value is NaN out of lines', () => {
    const rows = [
      getRow(2020, 1, 'a'),
      getRow(2021, NaN, 'a'),
      getRow(NaN, 2, 'a'),
      getRow(2022, 3, 'a'),
    ];
    expect(getDatums(getQuantitativeBuilder(rows).build()).lines).toEqual([
      ['a', [0, 3]],
    ]);
  });

  it('has one line in the first default color if the user sets no color dimension', () => {
    const config = getQuantitativeBuilder().stroke(null).build();
    expect(getDatums(config).lines).toEqual([['', [0, 1, 2, 3, 4]]]);
    expect(config.color.scale('')).toBe('#4e79a7');
  });

  it('has no lines, and domains of zero, if there are no data', () => {
    const quantitative = getQuantitativeBuilder([]).build();
    expect(getDatums(quantitative).lines).toEqual([]);
    expect(quantitative.x.domain).toEqual([0, 0]);
    expect(quantitative.y.domain).toEqual([0, 0]);
    expect(getDateBuilder([]).build().x.domain).toEqual([
      new Date(0),
      new Date(0),
    ]);
  });

  it('holds what the user asked for on the spec', () => {
    const { spec } = getQuantitativeBuilder()
      .curve(curveBasis)
      .labelLines(true)
      .pointerDetectionRadius(12)
      .pointMarkers((markers) => markers.radius(7))
      .areaFills((fills) => fills.opacity(0.4))
      .stroke((stroke) => stroke.width(5))
      .build();
    expect(spec.marksClass).toBe('vic-lines');
    expect(spec.data).toBe(data);
    expect(spec.curve).toBe(curveBasis);
    expect(spec.labelLines).toBeTrue();
    expect(spec.pointerDetectionRadius).toBe(12);
    expect(spec.pointMarkers?.radius).toBe(7);
    expect(spec.areaFills?.opacity).toBe(0.4);
    expect(spec.stroke.width).toBe(5);
    expect(spec.x.domain).toBeUndefined();
  });

  it('has default options if the user sets none', () => {
    const { spec } = getQuantitativeBuilder().build();
    expect(spec.curve).toBe(curveLinear);
    expect(spec.pointerDetectionRadius).toBe(80);
    expect(spec.pointMarkers).toBeUndefined();
    expect(spec.areaFills).toBeUndefined();
    expect(spec.stroke.width).toBe(2);
  });

  it('is not changed by later calls on the builder that made it', () => {
    const builder = getQuantitativeBuilder();
    const first = builder.build();
    const second = builder.data(data.slice(0, 1)).build();
    expect(first.y.values.length).toBe(5);
    expect(second.y.values.length).toBe(1);
  });
});

describe('VicLinesConfigBuilder', () => {
  it('throws if there is no x dimension', () => {
    expect(() => getBuilderWithoutX().build()).toThrowError(
      /X dimension is required/
    );
  });

  it('throws if there is no y dimension', () => {
    expect(() => getQuantitativeBuilder().y(null).build()).toThrowError(
      /Y dimension is required/
    );
  });
});

describe('getLinesValueIndices() and getLines()', () => {
  it('return the indices and lines of all the data if the chart has no value', () => {
    const config = getQuantitativeBuilder().build();
    expect(getLinesValueIndices(config, undefined)).toEqual([0, 1, 2, 3, 4]);
    expect(getLines(config, undefined)).toEqual([
      ['a', [0, 2, 4]],
      ['b', [1, 3]],
    ]);
  });

  it('return all the data whatever the value, for a config with no multiples dimension', () => {
    const config = getQuantitativeBuilder().build();
    expect(getLinesValueIndices(config, 'a')).toEqual(
      getLinesValueIndices(config, undefined)
    );
    expect(getLines(config, 'a')).toEqual(getLines(config, undefined));
  });
});

describe('getDataFromCategory()', () => {
  it('returns the data that the line joins', () => {
    const config = getQuantitativeBuilder([
      ...data,
      getRow(2023, null, 'b'),
    ]).build();
    expect(
      getDataFromCategory(config, getLines(config, undefined), 'b')
    ).toEqual([data[1], data[3]]);
  });

  it('returns an empty array if the category has no line', () => {
    const config = getQuantitativeBuilder().build();
    expect(
      getDataFromCategory(config, getLines(config, undefined), 'z')
    ).toEqual([]);
  });
});

describe('getLinesMarkerData()', () => {
  it('returns the key, index, category and display of each marker', () => {
    const config = getQuantitativeBuilder()
      .pointMarkers((markers) => markers.display((d) => Number(d.value) > 1))
      .build();
    expect(
      getLinesMarkerData(config, getDefined(config.spec.pointMarkers), [0, 2])
    ).toEqual([
      { key: 'a-2020', index: 0, category: 'a', display: 'none' },
      { key: 'a-2021', index: 2, category: 'a', display: 'block' },
    ]);
  });
});
