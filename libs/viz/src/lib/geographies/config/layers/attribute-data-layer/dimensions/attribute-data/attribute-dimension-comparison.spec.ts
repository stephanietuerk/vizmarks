/**
 * Compares each resolved attribute dimension with the class it replaces, for the same builder
 *  calls and the same data. The class is read through the attribute data layer, so the fills and
 *  display values are those that a map draws.
 *
 * Delete this file with the classes.
 */
import { interpolateRgb, scaleSqrt, select } from 'd3';
import { MultiPolygon } from 'geojson';
import { NumberValue } from '../../../../../../core/types/values';
import { GeographiesFeature } from '../../../../../geographies-feature';
import { GeographiesAttributeDataLayer } from '../../attribute-data-layer';
import { CategoricalBinsBuilder } from '../categorical-bins/categorical-bins-builder';
import { resolveCategoricalBins } from '../categorical-bins/categorical-bins-spec';
import { CustomBreaksBinsAttributeDataDimensionBuilder } from '../custom-breaks/custom-breaks-bins-builder';
import { resolveCustomBreaksBins } from '../custom-breaks/custom-breaks-bins-spec';
import { EqualFrequenciesAttributeDataDimensionBuilder } from '../equal-frequencies-bins/equal-frequencies-bins-builder';
import { resolveEqualFrequenciesBins } from '../equal-frequencies-bins/equal-frequencies-bins-spec';
import { EqualValueRangesBinsBuilder } from '../equal-value-ranges-bins/equal-value-ranges-bins-builder';
import { resolveEqualValueRangesBins } from '../equal-value-ranges-bins/equal-value-ranges-bins-spec';
import { NoBinsAttributeDataDimensionBuilder } from '../no-bins/no-bins-builder';
import { resolveNoBins } from '../no-bins/no-bins-spec';
import { ResolvedAttributeDimension } from './attribute-dimension-spec';

interface Row<Value> {
  id: string;
  value: Value;
}
type NumberRow = Row<NumberValue>;
type CategoryRow = Row<string | null | undefined>;
type Layer<Datum> = GeographiesAttributeDataLayer<Datum, null, MultiPolygon>;

const NUMBER_DATA: Record<string, NumberValue[]> = {
  'few integers': [5, 7, 6, 5, 7],
  'one integer': [4, 4, 4],
  'many integers': [0, 1, 2, 4, 60, 100, 33],
  decimals: [-3.7, 0.2, 1.5, 2.49, 12.51],
  'missing values': [8, null, 2, undefined, 3.5, NaN, 11],
  'only missing values': [null, undefined],
  'no rows': [],
};
const CATEGORY_DATA: Record<string, string[]> = {
  'two categories': ['a', 'b', 'a'],
  'four categories': ['d', 'a', 'c', 'a', 'b'],
  'an empty string': ['', 'a'],
  'no rows': [],
};
const COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];

function getRows<Value>(values: Value[]): Row<Value>[] {
  return values.map((value, i) => ({ id: `geography-${i}`, value }));
}

function getLayer<Datum extends { id: string }>(
  attributeDimension: Layer<Datum>['attributeDimension'],
  data: Datum[]
): Layer<Datum> {
  const layer = new GeographiesAttributeDataLayer<Datum, null, MultiPolygon>({
    attributeDimension,
    customFills: undefined,
    data,
    enableEventActions: true,
    featureClass: () => '',
    geographies: [],
    geographyIndexAccessor: (d) => d.id,
    labels: undefined,
    marksClass: '',
    mixBlendMode: 'normal',
    stroke: undefined,
  });
  layer.setFeatureIndexAccessor((feature) => `${feature.id}`);
  return layer;
}

function getLayerDisplayValue<Datum>(layer: Layer<Datum>, id: string): string {
  const feature: GeographiesFeature<null, MultiPolygon> = {
    type: 'Feature',
    id,
    geometry: { type: 'MultiPolygon', coordinates: [] },
    properties: null,
  };
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  select(path).datum(feature);
  return layer.getTooltipData(path).attributeValue;
}

function expectSameRows<Datum extends Row<NumberValue | string>>(
  resolved: ResolvedAttributeDimension,
  layer: Layer<Datum>
): void {
  expect(resolved.range).toEqual(layer.attributeDimension.range);
  expect(resolved.nullColor).toBe(layer.attributeDimension.nullColor);
  layer.data.forEach((datum, i) => {
    expect(resolved.fillAt(i)).toBe(layer.getAttributeFill(datum.id));
    const isMissing = datum.value === null || datum.value === undefined;
    if (isMissing && !layer.attributeDimension.formatFunction) {
      // The layer throws or returns 'NaN' here.
      expect(resolved.displayValueAt(i)).toBeUndefined();
      return;
    }
    expect(resolved.displayValueAt(i)).toBe(
      getLayerDisplayValue(layer, datum.id)
    );
  });
}

/** The classes have the domain [undefined, undefined] where the resolved dimensions have [0, 0]. */
function getExpectedDomain(
  classDomain: [number, number],
  data: NumberRow[]
): [number, number] {
  if (data.some((d) => d.value !== null && d.value !== undefined)) {
    return classDomain;
  }
  return classDomain[0] === undefined ? [0, 0] : classDomain;
}

function forEachNumberData(
  setups: Record<string, (data: NumberRow[]) => void>
): void {
  Object.entries(setups).forEach(([setup, compare]) => {
    Object.entries(NUMBER_DATA).forEach(([name, values]) => {
      it(`${setup}: ${name}`, () => compare(getRows(values)));
    });
  });
}

describe('Resolved attribute dimensions compared with the classes', () => {
  describe('categorical bins', () => {
    const getBuilder = () =>
      new CategoricalBinsBuilder<CategoryRow>().valueAccessor((d) => d.value);
    const setups: Record<string, () => CategoricalBinsBuilder<CategoryRow>> = {
      'default options': getBuilder,
      'default valueAccessor': () => new CategoricalBinsBuilder<CategoryRow>(),
      'user domain': () => getBuilder().domain(['b', 'z', 'a', 'b']),
      'one color': () => getBuilder().range(['red']),
      'as many colors as two categories': () =>
        getBuilder().range(['red', 'blue']),
      'more colors than categories': () => getBuilder().range(COLORS),
      'formatFunction and nullColor': () =>
        getBuilder()
          .formatFunction((d) => `${d.id}: ${d.value}`)
          .nullColor('black'),
    };
    const compare = (
      builder: CategoricalBinsBuilder<CategoryRow>,
      data: CategoryRow[]
    ) => {
      const resolved = resolveCategoricalBins(builder._buildSpec(), data);
      const dimension = builder._build();
      const layer = getLayer(dimension, data);
      expect(resolved.domain).toEqual(dimension.getDomain());
      expectSameRows(resolved, layer);
    };

    Object.entries(setups).forEach(([setup, getSetupBuilder]) => {
      Object.entries(CATEGORY_DATA).forEach(([name, values]) => {
        it(`${setup}: ${name}`, () =>
          compare(getSetupBuilder(), getRows(values)));
      });
    });

    it('user domain: missing categories', () => {
      compare(getBuilder().domain(['a', 'b']), getRows(['a', null, undefined]));
    });

    it('differs for a missing category if there is no user domain: it is not in the domain, and its row has nullColor', () => {
      const data = getRows([null, 'a', 'b', undefined]);
      const builder = getBuilder().range(COLORS).nullColor('black');
      const resolved = resolveCategoricalBins(builder._buildSpec(), data);
      const dimension = builder._build();
      const layer = getLayer(dimension, data);

      expect(dimension.getDomain()).toEqual([null, 'a', 'b', undefined]);
      expect(resolved.domain).toEqual(['a', 'b']);
      expect(dimension.range).toEqual(['red', 'blue', 'green', 'yellow']);
      expect(resolved.range).toEqual(['red', 'blue']);
      // The layer stores a null value as undefined, so both rows get the color of undefined.
      expect(data.map((d) => layer.getAttributeFill(d.id))).toEqual([
        'yellow',
        'blue',
        'green',
        'yellow',
      ]);
      expect(data.map((_, i) => resolved.fillAt(i))).toEqual([
        'black',
        'red',
        'blue',
        'black',
      ]);
    });
  });

  describe('no bins', () => {
    const getBuilder = () =>
      new NoBinsAttributeDataDimensionBuilder<NumberRow>().valueAccessor(
        (d) => d.value
      );
    const compareWith =
      (builder: NoBinsAttributeDataDimensionBuilder<NumberRow>) =>
      (data: NumberRow[]) => {
        const resolved = resolveNoBins(builder._buildSpec(), data);
        const dimension = builder._build();
        const layer = getLayer(dimension, data);
        expect(resolved.domain).toEqual(
          getExpectedDomain(dimension.domain, data)
        );
        expectSameRows(resolved, layer);
      };
    forEachNumberData({
      'default options': compareWith(getBuilder()),
      'user domain': compareWith(getBuilder().domain([0, 10])),
      'reversed user domain': compareWith(getBuilder().domain([10, 0])),
      'one color': compareWith(getBuilder().range(['red'])),
      'three colors': compareWith(getBuilder().range(['red', 'blue', 'green'])),
      'formatSpecifier, interpolator and scale': compareWith(
        getBuilder()
          .formatSpecifier('.1f')
          .interpolator(interpolateRgb)
          .scale(() => scaleSqrt<string>())
      ),
      'formatFunction and nullColor': compareWith(
        getBuilder()
          .formatFunction((d) => `${d.id}: ${d.value}`)
          .nullColor('black')
      ),
    });
  });

  describe('equal value ranges bins', () => {
    const getBuilder = () =>
      new EqualValueRangesBinsBuilder<NumberRow>().valueAccessor(
        (d) => d.value
      );
    const compareWith =
      (builder: EqualValueRangesBinsBuilder<NumberRow>) =>
      (data: NumberRow[]) => {
        const resolved = resolveEqualValueRangesBins(
          builder._buildSpec(),
          data
        );
        const dimension = builder._build();
        const layer = getLayer(dimension, data);
        expect(resolved.domain).toEqual(
          getExpectedDomain(dimension['calculatedDomain'], data)
        );
        expect(resolved.numBins).toBe(dimension['calculatedNumBins']);
        expectSameRows(resolved, layer);
      };
    forEachNumberData({
      'default options': compareWith(getBuilder()),
      'user domain': compareWith(getBuilder().domain([0, 10])),
      'reversed user domain': compareWith(getBuilder().domain([10, 0])),
      'fewer colors than bins': compareWith(
        getBuilder().numBins(5).range(['red', 'blue'])
      ),
      'as many colors as bins': compareWith(
        getBuilder().numBins(6).range(COLORS)
      ),
      'more colors than bins': compareWith(
        getBuilder().numBins(4).range(COLORS)
      ),
      'one color': compareWith(getBuilder().range(['red'])),
      'one bin': compareWith(getBuilder().numBins(1)),
      'integer formatSpecifier': compareWith(
        getBuilder().numBins(5).formatSpecifier(',.0f')
      ),
      'integer formatSpecifier and two colors': compareWith(
        getBuilder().numBins(5).range(['red', 'blue']).formatSpecifier('.0f')
      ),
      'integer formatSpecifier and user domain': compareWith(
        getBuilder().numBins(5).domain([1.4, 3.6]).formatSpecifier('.0f')
      ),
      'decimal formatSpecifier': compareWith(
        getBuilder().numBins(5).formatSpecifier('.1f')
      ),
      'interpolator, formatFunction and nullColor': compareWith(
        getBuilder()
          .numBins(5)
          .interpolator(interpolateRgb)
          .formatFunction((d) => `${d.id}: ${d.value}`)
          .nullColor('black')
      ),
    });
  });

  describe('equal frequencies bins', () => {
    const getBuilder = () =>
      new EqualFrequenciesAttributeDataDimensionBuilder<NumberRow>().valueAccessor(
        (d) => d.value
      );
    const compareWith =
      (builder: EqualFrequenciesAttributeDataDimensionBuilder<NumberRow>) =>
      (data: NumberRow[]) => {
        const resolved = resolveEqualFrequenciesBins(
          builder._buildSpec(),
          data
        );
        const dimension = builder._build();
        const layer = getLayer(dimension, data);
        expect(resolved.scale.domain()).toEqual(dimension.getScale().domain());
        expect(resolved.numBins).toBe(dimension['calculatedNumBins']);
        expectSameRows(resolved, layer);
      };
    forEachNumberData({
      'default options': compareWith(getBuilder()),
      'fewer colors than bins': compareWith(
        getBuilder().numBins(3).range(['red', 'blue'])
      ),
      'as many colors as bins': compareWith(
        getBuilder().numBins(6).range(COLORS)
      ),
      'more colors than bins': compareWith(
        getBuilder().numBins(2).range(COLORS)
      ),
      'one color': compareWith(getBuilder().range(['red'])),
      'one bin': compareWith(getBuilder().numBins(1)),
      'formatSpecifier, interpolator and nullColor': compareWith(
        getBuilder()
          .formatSpecifier('.0f')
          .interpolator(interpolateRgb)
          .nullColor('black')
      ),
      formatFunction: compareWith(
        getBuilder().formatFunction((d) => `${d.id}: ${d.value}`)
      ),
    });
  });

  describe('custom breaks bins', () => {
    const getBuilder = () =>
      new CustomBreaksBinsAttributeDataDimensionBuilder<NumberRow>()
        .valueAccessor((d) => d.value)
        .breakValues([0, 2, 5, 10, 50]);
    const compareWith =
      (builder: CustomBreaksBinsAttributeDataDimensionBuilder<NumberRow>) =>
      (data: NumberRow[]) => {
        const resolved = resolveCustomBreaksBins(builder._buildSpec(), data);
        const dimension = builder._build();
        const layer = getLayer(dimension, data);
        expect(resolved.breakValues).toEqual(dimension.breakValues);
        expect(resolved.scale.domain()).toEqual(dimension['calculatedDomain']);
        expect(resolved.numBins).toBe(dimension['calculatedNumBins']);
        expectSameRows(resolved, layer);
      };
    forEachNumberData({
      'default options': compareWith(getBuilder()),
      'unsorted breakValues': compareWith(
        getBuilder().breakValues([50, 0, 10, 2, 5])
      ),
      'two breakValues': compareWith(getBuilder().breakValues([2, 5])),
      'fewer colors than bins': compareWith(
        getBuilder().range(['red', 'blue', 'green'])
      ),
      'as many colors as bins': compareWith(
        getBuilder().range(COLORS.slice(0, 4))
      ),
      'more colors than bins': compareWith(getBuilder().range(COLORS)),
      'one color': compareWith(getBuilder().range(['red'])),
      'formatSpecifier, interpolator and nullColor': compareWith(
        getBuilder()
          .formatSpecifier('.1f')
          .interpolator(interpolateRgb)
          .nullColor('black')
      ),
      formatFunction: compareWith(
        getBuilder().formatFunction((d) => `${d.id}: ${d.value}`)
      ),
    });
  });
});
