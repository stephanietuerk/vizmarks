import { geoMercator } from 'd3';
import { FeatureCollection, Polygon, Position } from 'geojson';
import { VicGeographiesConfigBuilder } from './geographies-builder';
import { GeographiesConfig } from './geographies-config';
import { getDefined } from '../../testing/get-defined';

type Datum = { value: number; state: string };
type Properties = { name: string };

const boundary: FeatureCollection<Polygon, Properties> = {
  type: 'FeatureCollection',
  features: ['AL', 'AK'].map((name) => ({
    type: 'Feature',
    properties: { name },
    geometry: { type: 'Polygon', coordinates: new Array<Position[]>() },
  })),
};

describe('VicGeographiesConfigBuilder', () => {
  let builder: VicGeographiesConfigBuilder<Datum, Properties, Polygon>;

  beforeEach(() => {
    builder = new VicGeographiesConfigBuilder<Datum, Properties, Polygon>()
      .boundary(boundary)
      .featureIndexAccessor((feature) => feature.properties.name);
  });

  function addAttributeDataLayer(): void {
    builder.attributeDataLayer((layer) =>
      layer
        .geographies(boundary.features)
        .data([
          { state: 'AL', value: 1 },
          { state: 'AK', value: 2 },
        ])
        .geographyIndexAccessor((d) => d.state)
        .noBins((bins) =>
          bins.valueAccessor((d) => d.value).range(['red', 'blue'])
        )
    );
  }

  function addGeojsonPropertiesLayer(fill: string): void {
    builder.geojsonPropertiesLayer((layer) =>
      layer.geographies(boundary.features).fill(fill)
    );
  }

  function getFills(
    config: GeographiesConfig<Datum, Properties, Polygon>
  ): string[] {
    return config.layers.map((layer) => layer.fill(boundary.features[0]));
  }

  describe('layers', () => {
    it('are the attribute data layer and then the geojson properties layers, whatever order they were added in', () => {
      addGeojsonPropertiesLayer('gray');
      addGeojsonPropertiesLayer('lime');
      addAttributeDataLayer();
      const config = builder.getConfig();
      expect(config.layers.map((layer) => layer.kind)).toEqual([
        'attributeData',
        'geojsonProperties',
        'geojsonProperties',
      ]);
      expect(config.layers.map((layer) => layer.id)).toEqual([0, 1, 2]);
      expect(config.layers[0]).toBe(getDefined(config.attributeDataLayer));
      expect(getFills(config)).toEqual(['rgb(255, 0, 0)', 'gray', 'lime']);
    });
    it('have ids from 0 if there is no attribute data layer', () => {
      addGeojsonPropertiesLayer('gray');
      addGeojsonPropertiesLayer('lime');
      const config = builder.getConfig();
      expect(config.attributeDataLayer).toBeUndefined();
      expect(config.layers.map((layer) => layer.id)).toEqual([0, 1]);
    });
    it('throws if there are none', () => {
      expect(() => builder.getConfig()).toThrowError(
        'At least one layer is required'
      );
    });
  });

  it('gives one geojson properties layer each time if it is reused and the layer is added before each getConfig()', () => {
    addGeojsonPropertiesLayer('gray');
    expect(getFills(builder.getConfig())).toEqual(['gray']);
    addGeojsonPropertiesLayer('lime');
    expect(getFills(builder.getConfig())).toEqual(['lime']);
  });

  describe('projection()', () => {
    beforeEach(() => addAttributeDataLayer());

    it('is a new default projection for every config if not called', () => {
      const projection = builder.getConfig().spec.projection;
      const other = builder.getConfig().spec.projection;
      expect(projection).not.toBe(other);
      projection.scale(5);
      expect(other.scale()).not.toBe(5);
    });
    it('sets the projection', () => {
      const projection = geoMercator();
      builder.projection(projection);
      expect(builder.getConfig().spec.projection).toBe(projection);
    });
  });

  it('throws if labels have no valueAccessor', () => {
    builder.geojsonPropertiesLayer((layer) =>
      layer
        .geographies(boundary.features)
        .fill('gray')
        .labels((labels) => labels.color('black'))
    );
    expect(() => builder.getConfig()).toThrowError(
      'Geographies Labels: a valueAccessor is required.'
    );
  });

  it('throws if the attribute dimension has no valueAccessor', () => {
    builder.attributeDataLayer((layer) =>
      layer
        .data([])
        .geographyIndexAccessor((d) => d.state)
        .noBins(() => undefined)
    );
    expect(() => builder.getConfig()).toThrowError(
      /No Bins Dimension: valueAccessor is required/
    );
  });
});
