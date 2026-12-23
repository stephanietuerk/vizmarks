import { Polygon } from 'geojson';
import { NumberValue } from '../../../../core/types/values';
import { GeographiesFeature } from '../../../geographies-feature';
import { GeographiesAttributeDataLayerBuilder } from './attribute-data-layer-builder';
import { resolveAttributeDataLayer } from './attribute-data-layer-spec';

interface Datum {
  state: string;
  value?: NumberValue;
  region?: string;
}
type Properties = { name: string };
type Feature = GeographiesFeature<Properties, Polygon>;

function getFeature(name: string): Feature {
  return {
    type: 'Feature',
    properties: { name },
    geometry: { type: 'Polygon', coordinates: [] },
  };
}

function getBuilder(data: Datum[]) {
  return new GeographiesAttributeDataLayerBuilder<Datum, Properties, Polygon>()
    .geographies([])
    .data(data)
    .geographyIndexAccessor((d) => d?.state);
}

function getNumberBuilder(data: Datum[]) {
  return getBuilder(data).customBreaksBins((bins) =>
    bins
      .valueAccessor((d) => d.value)
      .breakValues([0, 5, 10])
      .range(['red', 'blue'])
      .nullColor('black')
  );
}

function getRegionBuilder(data: Datum[]) {
  return getBuilder(data).categoricalBins((bins) =>
    bins
      .valueAccessor((d) => d.region)
      .range(['red', 'blue', 'green'])
      .nullColor('black')
  );
}

function resolve(builder: ReturnType<typeof getBuilder>) {
  return resolveAttributeDataLayer(
    builder._build(),
    0,
    (feature) => feature.properties.name
  );
}

describe('resolveAttributeDataLayer()', () => {
  const data: Datum[] = [
    { state: 'AL', value: 1 },
    { state: 'AK', value: 7 },
  ];

  it('has the id and the spec it is given', () => {
    const spec = getNumberBuilder(data)._build();
    const layer = resolveAttributeDataLayer(
      spec,
      3,
      (feature) => feature.properties.name
    );
    expect(layer.kind).toBe('attributeData');
    expect(layer.id).toBe(3);
    expect(layer.spec).toBe(spec);
  });

  it('fills a geography according to its datum', () => {
    const layer = resolve(getNumberBuilder(data));
    expect(layer.fill(getFeature('AL'))).toBe('red');
    expect(layer.fill(getFeature('AK'))).toBe('blue');
  });

  it('gives the tooltip data of a geography', () => {
    const layer = resolve(getNumberBuilder(data));
    expect(layer.tooltipData(getFeature('AK'))).toEqual({
      datum: data[1],
      geography: 'AK',
      attributeValue: '7',
      color: 'blue',
    });
  });

  describe('if there are several data for a geography', () => {
    it('uses only the first, for the geography and for the attribute dimension', () => {
      const first = { state: 'AL', region: 'south' };
      const layer = resolve(
        getRegionBuilder([
          first,
          { state: 'AL', region: 'north' },
          { state: 'AK', region: 'west' },
        ])
      );
      expect([...layer.datumByGeography.keys()]).toEqual(['AL', 'AK']);
      expect(layer.datumByGeography.get('AL')).toBe(first);
      expect(layer.attributeDimension.scale.domain()).toEqual([
        'south',
        'west',
      ]);
      expect(layer.fill(getFeature('AL'))).toBe('red');
      expect(layer.fill(getFeature('AK'))).toBe('blue');
    });
  });

  describe('if a datum has no value', () => {
    it('has nullColor and no attribute value for a number', () => {
      const datum: Datum = { state: 'AL', value: null };
      const layer = resolve(getNumberBuilder([datum]));
      expect(layer.fill(getFeature('AL'))).toBe('black');
      expect(layer.tooltipData(getFeature('AL'))).toEqual({
        datum,
        geography: 'AL',
        attributeValue: undefined,
        color: 'black',
      });
    });
    it('has nullColor for a category, which does not use up a color', () => {
      const layer = resolve(
        getRegionBuilder([
          { state: 'AL', region: 'south' },
          { state: 'AK', region: undefined },
          { state: 'AZ', region: 'west' },
        ])
      );
      expect(layer.attributeDimension.scale.domain()).toEqual([
        'south',
        'west',
      ]);
      expect(layer.fill(getFeature('AL'))).toBe('red');
      expect(layer.fill(getFeature('AK'))).toBe('black');
      expect(layer.fill(getFeature('AZ'))).toBe('blue');
    });
  });

  describe('if a geography has no datum', () => {
    it('has nullColor and no attribute value', () => {
      const layer = resolve(getNumberBuilder(data));
      expect(layer.fill(getFeature('TX'))).toBe('black');
      expect(layer.tooltipData(getFeature('TX'))).toEqual({
        datum: undefined,
        geography: 'TX',
        attributeValue: undefined,
        color: 'black',
      });
    });
    it('calls shouldApply and formatFunction with undefined, but not geographyIndexAccessor', () => {
      const geographyIndexAccessor = jasmine
        .createSpy('geographyIndexAccessor')
        .and.callFake((d: Datum) => d.state);
      const formatFunction = jasmine
        .createSpy('formatFunction')
        .and.returnValue('none');
      const shouldApply = jasmine.createSpy('shouldApply');
      const layer = resolve(
        getBuilder(data)
          .geographyIndexAccessor(geographyIndexAccessor)
          .customFills([{ defId: 'dots', shouldApply }])
          .noBins((bins) =>
            bins.valueAccessor((d) => d.value).formatFunction(formatFunction)
          )
      );
      geographyIndexAccessor.calls.reset();
      layer.fill(getFeature('TX'));
      expect(shouldApply).toHaveBeenCalledOnceWith(undefined);
      expect(layer.tooltipData(getFeature('TX')).attributeValue).toBe('none');
      expect(geographyIndexAccessor).not.toHaveBeenCalled();
      expect(formatFunction).toHaveBeenCalledOnceWith(undefined);
    });
  });

  describe('custom fills', () => {
    it('win over the attribute fill, the last one that applies first, but are not the tooltip color', () => {
      const layer = resolve(
        getNumberBuilder(data).customFills([
          { defId: 'dots', shouldApply: (d) => Number(d?.value) > 0 },
          { defId: 'stripes', shouldApply: (d) => Number(d?.value) > 5 },
        ])
      );
      expect(layer.fill(getFeature('AL'))).toBe('url(#dots)');
      expect(layer.fill(getFeature('AK'))).toBe('url(#stripes)');
      expect(layer.tooltipData(getFeature('AK')).color).toBe('blue');
    });
  });
});
