import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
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

function geographiesConfig(linejoin: string) {
  return new VicGeographiesConfigBuilder<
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
        .stroke((stroke) => stroke.linejoin(linejoin))
    )
    .getConfig();
}

@Component({
  selector: 'vic-test-geographies-stroke',
  template: `
    <vic-map-chart [config]="chartConfig">
      <svg:g
        vic-primary-marks-geographies
        svg-elements
        [config]="geographiesConfig()"
      ></svg:g>
    </vic-map-chart>
  `,
  imports: [VicChartModule, VicGeographiesModule],
})
class GeographiesStrokeComponent {
  chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .transitionDuration(0)
    .getConfig();
  geographiesConfig = signal(geographiesConfig('bevel'));
}

describe('GeographiesComponent stroke', () => {
  let fixture: ComponentFixture<GeographiesStrokeComponent>;

  function getLinejoin(): string {
    const path = fixture.nativeElement.querySelector(
      '.vic-geographies-feature'
    );
    return getComputedStyle(path).strokeLinejoin;
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(GeographiesStrokeComponent);
    fixture.detectChanges();
  });

  it('applies the linejoin from the config', () => {
    expect(getLinejoin()).toBe('bevel');
  });

  it('applies a changed linejoin on update', async () => {
    fixture.componentInstance.geographiesConfig.set(geographiesConfig('round'));
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(getLinejoin()).toBe('round');
  });
});
