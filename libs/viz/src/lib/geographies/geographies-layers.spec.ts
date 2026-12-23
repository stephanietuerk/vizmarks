import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Feature, FeatureCollection, Polygon } from 'geojson';
import { VicChartConfigBuilder, VicChartModule } from '../charts';
import { VicMapLegendModule } from '../map-legend';
import { VicGeographiesConfigBuilder } from './config/geographies-builder';
import { GeographiesConfig } from './config/geographies-config';
import { GeographiesHoverEmitTooltipData } from './events/actions/geographies-hover-actions';
import { GeographiesInteractionOutput } from './events/geographies-interaction-output';
import { VicGeographiesModule } from './geographies.module';

type Datum = { name: string; region: string | null };
type Properties = { name: string };

function getSquare(name: string, x: number): Feature<Polygon, Properties> {
  return {
    type: 'Feature',
    properties: { name },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [x, 40],
          [x, 41],
          [x + 1, 41],
          [x + 1, 40],
          [x, 40],
        ],
      ],
    },
  };
}

const features = ['a', 'b', 'c'].map((name, i) => getSquare(name, i - 100));
const boundary: FeatureCollection<Polygon, Properties> = {
  type: 'FeatureCollection',
  features,
};

function getBuilder() {
  return new VicGeographiesConfigBuilder<Datum, Properties, Polygon>()
    .boundary(boundary)
    .featureIndexAccessor((feature) => feature.properties.name);
}

function getGeojsonOnlyConfig() {
  return getBuilder()
    .geojsonPropertiesLayer((layer) =>
      layer.geographies(features).fill('gray').enableEventActions(true)
    )
    .geojsonPropertiesLayer((layer) =>
      layer.geographies([features[2]]).fill('lime').enableEventActions(true)
    )
    .getConfig();
}

function getMissingCategoryConfig() {
  return getBuilder()
    .attributeDataLayer((layer) =>
      layer
        .geographies(features)
        .data([
          { name: 'a', region: 'south' },
          { name: 'b', region: null },
          { name: 'c', region: 'west' },
        ])
        .geographyIndexAccessor((d) => d.name)
        .categoricalBins((bins) =>
          bins
            .valueAccessor((d) => d.region)
            .range(['red', 'blue', 'green'])
            .nullColor('black')
        )
    )
    .getConfig();
}

@Component({
  selector: 'vic-test-geographies-layers',
  template: `
    <vic-map-chart [config]="chartConfig">
      <vic-map-legend
        html-elements-before
        [width]="200"
        [height]="20"
      ></vic-map-legend>
      @if (geographiesConfig(); as config) {
        <svg:g
          vic-primary-marks-geographies
          svg-elements
          [config]="config"
          vicGeographiesEvents
          [hoverActions]="hoverActions"
          (interactionOutput)="output = $event"
        ></svg:g>
      }
    </vic-map-chart>
  `,
  imports: [VicChartModule, VicGeographiesModule, VicMapLegendModule],
})
class GeographiesLayersComponent {
  chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .transitionDuration(0)
    .getConfig();
  geographiesConfig = signal<
    GeographiesConfig<Datum, Properties, Polygon> | undefined
  >(undefined);
  hoverActions = [new GeographiesHoverEmitTooltipData<Datum>()];
  output: GeographiesInteractionOutput<Datum> | null = null;
}

describe('GeographiesComponent layers in a chart', () => {
  let fixture: ComponentFixture<GeographiesLayersComponent>;

  function draw(config: GeographiesConfig<Datum, Properties, Polygon>): void {
    fixture = TestBed.createComponent(GeographiesLayersComponent);
    fixture.componentInstance.geographiesConfig.set(config);
    fixture.detectChanges();
  }

  function getPaths(layer: number): SVGPathElement[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll(
        `.vic-geographies-layer-${layer} path`
      )
    );
  }

  it('fills and hovers the right layer if there is no attribute data layer', () => {
    draw(getGeojsonOnlyConfig());
    expect(getPaths(0).map((path) => path.getAttribute('fill'))).toEqual([
      'gray',
      'gray',
      'gray',
    ]);
    getPaths(0)[1].dispatchEvent(new PointerEvent('pointerenter'));
    expect(fixture.componentInstance.output?.geography).toBe('b');
    expect(fixture.componentInstance.output?.color).toBe('gray');
    getPaths(1)[0].dispatchEvent(new PointerEvent('pointerenter'));
    expect(fixture.componentInstance.output?.geography).toBe('c');
    expect(fixture.componentInstance.output?.color).toBe('lime');
  });

  it('fills a geography with no category with nullColor and leaves the category out of the legend', () => {
    draw(getMissingCategoryConfig());
    expect(getPaths(0).map((path) => path.getAttribute('fill'))).toEqual([
      'red',
      'black',
      'blue',
    ]);
    const legend: HTMLElement =
      fixture.nativeElement.querySelector('vic-map-legend');
    const values = Array.from(legend.querySelectorAll('.vic-value'));
    const colors = Array.from(
      legend.querySelectorAll<HTMLElement>('.vic-legend-color')
    );
    expect(values.map((value) => value.textContent.trim())).toEqual([
      'south',
      'west',
    ]);
    expect(colors.map((color) => color.style.backgroundColor)).toEqual([
      'red',
      'blue',
    ]);
  });
});
