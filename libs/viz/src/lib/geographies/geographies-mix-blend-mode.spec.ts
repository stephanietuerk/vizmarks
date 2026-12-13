import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Feature, FeatureCollection, Polygon } from 'geojson';
import { VicChartConfigBuilder, VicChartModule } from '../charts';
import { VicGeographiesConfigBuilder } from './config/geographies-builder';
import { VicGeographiesModule } from './geographies.module';

type Properties = { name: string };

const features: Feature<Polygon, Properties>[] = [
  {
    type: 'Feature',
    properties: { name: 'a' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [0, 1],
          [1, 1],
          [1, 0],
          [0, 0],
        ],
      ],
    },
  },
];
const boundary: FeatureCollection<Polygon, Properties> = {
  type: 'FeatureCollection',
  features,
};

@Component({
  selector: 'vic-test-geographies-mix-blend-mode',
  template: `
    <vic-map-chart [config]="chartConfig">
      <svg:g
        vic-primary-marks-geographies
        svg-elements
        [config]="geographiesConfig"
      ></svg:g>
    </vic-map-chart>
  `,
  imports: [VicChartModule, VicGeographiesModule],
})
class GeographiesMixBlendModeComponent {
  chartConfig = new VicChartConfigBuilder().getConfig();
  geographiesConfig = new VicGeographiesConfigBuilder<
    { name: string; value: number },
    Properties,
    Polygon
  >()
    .boundary(boundary)
    .featureIndexAccessor((d) => d.properties.name)
    .attributeDataLayer((layer) =>
      layer
        .geographies(features)
        .data([{ name: 'a', value: 1 }])
        .geographyIndexAccessor((d) => d.name)
        .noBins((bins) => bins.valueAccessor((d) => d.value))
    )
    .mixBlendMode('multiply')
    .getConfig();
}

describe('GeographiesComponent in a chart', () => {
  it('applies the mix blend mode from the config', () => {
    const fixture = TestBed.createComponent(GeographiesMixBlendModeComponent);
    fixture.detectChanges();
    const geographies = fixture.nativeElement.querySelector(
      '[vic-primary-marks-geographies]'
    );
    expect(getComputedStyle(geographies).mixBlendMode).toBe('multiply');
  });
});
