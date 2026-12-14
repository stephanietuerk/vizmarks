/* eslint-disable @typescript-eslint/no-explicit-any */
import { OrdinalVisualValueDimension } from '../../../../data-dimensions/ordinal/ordinal-visual-value/ordinal-visual-value';
import { OrdinalVisualValueDimensionBuilder } from '../../../../data-dimensions/ordinal/ordinal-visual-value/ordinal-visual-value-builder';
import { GeographiesGeojsonPropertiesLayer } from './geojson-properties-layer';

const features = [
  { name: 'Alabama' },
  { name: 'Alaska' },
  { name: 'Arizona' },
  { name: 'California' },
  { name: 'Colorado' },
];
function createLayer(): GeographiesGeojsonPropertiesLayer<
  { name: string },
  any
> {
  return new GeographiesGeojsonPropertiesLayer<{ name: string }, any>({
    customFills: undefined,
    enableEventActions: false,
    featureClass: () => '',
    fill: new OrdinalVisualValueDimensionBuilder<any, string, string>()
      .range(['lime'])
      ._build('Fill'),
    geographies: features as any,
    labels: undefined,
    marksClass: '',
    mixBlendMode: 'normal',
    stroke: undefined,
  });
}

describe('GeographiesGeojsonPropertiesLayer', () => {
  let layer: GeographiesGeojsonPropertiesLayer<{ name: string }, any>;

  describe('initPropertiesFromGeographies()', () => {
    beforeEach(() => {
      spyOn(
        OrdinalVisualValueDimension.prototype as any,
        'setPropertiesFromData'
      );
      layer = createLayer();
    });
    it('calls setPropertiesFromData once if fill dimension exists', () => {
      expect(
        (layer as any).fill.setPropertiesFromData
      ).toHaveBeenCalledOnceWith(features);
    });
  });
});
