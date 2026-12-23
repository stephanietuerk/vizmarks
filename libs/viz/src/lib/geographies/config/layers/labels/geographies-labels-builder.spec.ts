import { geoAlbersUsa } from 'd3';
import { MultiPolygon, Polygon } from 'geojson';
import { GeographiesFeature } from '../../../geographies-feature';
import { GeographiesLabelsBuilder } from './geographies-labels-builder';

type Properties = { name: string };

const projection = geoAlbersUsa();
const denver = [-105, 39.7];
const london = [-0.1, 51.5];

function getPolygon(
  coordinates: number[][]
): GeographiesFeature<Properties, Polygon> {
  return {
    type: 'Feature',
    properties: { name: 'polygon' },
    geometry: { type: 'Polygon', coordinates: [coordinates] },
  };
}

function getMultiPolygon(
  ...points: number[][]
): GeographiesFeature<Properties, MultiPolygon> {
  return {
    type: 'Feature',
    properties: { name: 'multipolygon' },
    geometry: {
      type: 'MultiPolygon',
      coordinates: points.map((point) => [[point]]),
    },
  };
}

describe('GeographiesLabelsBuilder', () => {
  const builder = new GeographiesLabelsBuilder<Properties>();

  describe('positionWithPolylabel()', () => {
    const square = [
      [-106, 39],
      [-104, 39],
      [-104, 41],
      [-106, 41],
      [-106, 39],
    ];
    it('leaves out the points that the projection does not show', () => {
      const shown = builder.positionWithPolylabel(
        getPolygon(square),
        projection
      );
      const partlyShown = builder.positionWithPolylabel(
        getPolygon([...square, london]),
        projection
      );
      expect(partlyShown).toEqual(shown);
    });
    it('throws if the projection shows no point of the feature', () => {
      expect(() =>
        builder.positionWithPolylabel(getPolygon([london]), projection)
      ).toThrowError(/the feature cannot be positioned/);
    });
  });

  describe('positionHawaiiOnGeoAlbersUsa()', () => {
    it('is between the first and last polygons, at the height of the first', () => {
      const start = projection([-105, 39.7]);
      const end = projection([-100, 41]);
      const position = builder.positionHawaiiOnGeoAlbersUsa(
        getMultiPolygon(denver, [-100, 41]),
        projection
      );
      expect(position.x).toBeCloseTo(((start?.[0] ?? 0) + (end?.[0] ?? 0)) / 2);
      expect(position.y).toBeCloseTo(start?.[1] ?? 0);
    });
    it('throws if the projection does not show the feature', () => {
      expect(() =>
        builder.positionHawaiiOnGeoAlbersUsa(
          getMultiPolygon(denver, london),
          projection
        )
      ).toThrowError(/the feature cannot be positioned/);
    });
  });
});
