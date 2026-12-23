import { schemeTableau10 } from 'd3';
import { Polygon, Position } from 'geojson';
import { GeographiesFeature } from '../../../geographies-feature';
import { GeographiesGeojsonPropertiesLayerBuilder } from './geojson-properties-layer-builder';
import { resolveGeojsonPropertiesLayer } from './geojson-properties-layer-spec';

type Properties = { name: string; region: string };
type Feature = GeographiesFeature<Properties, Polygon>;

const [alabama, alaska]: Feature[] = [
  { name: 'Alabama', region: 'south' },
  { name: 'Alaska', region: 'west' },
].map((properties) => ({
  type: 'Feature',
  properties,
  geometry: { type: 'Polygon', coordinates: new Array<Position[]>() },
}));

function getBuilder() {
  return new GeographiesGeojsonPropertiesLayerBuilder<
    Properties,
    Polygon
  >().geographies([alabama, alaska]);
}

function resolve(builder: ReturnType<typeof getBuilder>) {
  return resolveGeojsonPropertiesLayer(
    builder._build(),
    2,
    (feature) => feature.properties.name
  );
}

describe('resolveGeojsonPropertiesLayer()', () => {
  it('has the id it is given', () => {
    const layer = resolve(getBuilder());
    expect(layer.kind).toBe('geojsonProperties');
    expect(layer.id).toBe(2);
  });
  it('resolves the fill dimension with the geographies', () => {
    const layer = resolve(
      getBuilder().fill((fill) =>
        fill.valueAccessor((feature) => feature.properties.region)
      )
    );
    expect(layer.fillDimension.values).toEqual(['south', 'west']);
    expect(layer.fillDimension.domain).toEqual(['south', 'west']);
  });
  it('fills every geography with a color given as a string', () => {
    const layer = resolve(getBuilder().fill('gray'));
    expect(layer.fill(alabama)).toBe('gray');
    expect(layer.fill(alaska)).toBe('gray');
  });
  it('has the fill None if the fill is null', () => {
    expect(resolve(getBuilder().fill(null)).fill(alabama)).toBe('None');
  });
  it('takes its colors from schemeTableau10 if no fill is set', () => {
    // The default value, '', has the first color.
    expect(resolve(getBuilder()).fill(alabama)).toBe(schemeTableau10[1]);
  });
  it('calls the fill scale with the feature index', () => {
    const scale = jasmine.createSpy('scale').and.returnValue('red');
    const layer = resolve(
      getBuilder().fill((fill) =>
        fill.valueAccessor((feature) => feature.properties.region).scale(scale)
      )
    );
    expect(layer.fill(alaska)).toBe('red');
    expect(scale).toHaveBeenCalledOnceWith('Alaska');
  });
  it('uses a custom fill where it applies, also as the tooltip color', () => {
    const layer = resolve(
      getBuilder()
        .fill('gray')
        .customFills([
          {
            defId: 'dots',
            shouldApply: (feature) => feature.properties.region === 'west',
          },
        ])
    );
    expect(layer.fill(alabama)).toBe('gray');
    expect(layer.fill(alaska)).toBe('url(#dots)');
    expect(layer.tooltipData(alaska)).toEqual({
      datum: undefined,
      geography: 'Alaska',
      attributeValue: undefined,
      color: 'url(#dots)',
    });
  });
});
