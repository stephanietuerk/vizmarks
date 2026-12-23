import {
  ChangeDetectionStrategy,
  Component,
  Type,
  signal,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { GeoProjection, geoAlbersUsa, geoEquirectangular } from 'd3';
import { Feature, FeatureCollection, Polygon } from 'geojson';
import { VicChartModule } from '../charts/chart.module';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { NumberValue } from '../core/types/values';
import { ExternalAction } from '../interaction/external-action';
import { InteractionAction } from '../interaction/interaction-action';
import { ChartPoint } from '../interaction/marks-interaction';
import {
  describeInteractiveMarks,
  dispatchAt,
  getChartSvg,
  getInteractionService,
} from '../testing/describe-interactive-marks';
import { getDefined } from '../testing/get-defined';
import { VicHtmlTooltipModule } from '../tooltips/html-tooltip/html-tooltip.module';
import { VicHtmlTooltipConfigBuilder } from '../tooltips/html-tooltip/config/html-tooltip-builder';
import { HtmlTooltipConfig } from '../tooltips/html-tooltip/config/html-tooltip-config';
import { VicGeographiesConfigBuilder } from './config/geographies-builder';
import { GeographiesConfig } from './config/geographies-config';
import { GeographiesInteraction } from './geographies-interaction';
import { GeographiesComponent } from './geographies.component';
import { VicGeographiesModule } from './geographies.module';

interface Row {
  name: string;
  value: NumberValue;
}

interface Properties {
  name: string;
}

type Config = GeographiesConfig<Row, Properties, Polygon>;
type Interaction = GeographiesInteraction<Row, Properties, Polygon>;
type Marks = GeographiesComponent<Row, Properties, Polygon>;
type Action = InteractionAction<Interaction, Marks>;

/** The second row for AL is not used, and AZ is not on the map. */
const rows: Row[] = [
  { name: 'AL', value: 10 },
  { name: 'AL', value: 99 },
  { name: 'AK', value: 5 },
  { name: 'AZ', value: 1 },
];

/** A square of 1 by 1 degrees that starts at a longitude. */
function getSquare(name: string, x: number): Feature<Polygon, Properties> {
  const coordinates = [
    [x, 0],
    [x, 1],
    [x + 1, 1],
    [x + 1, 0],
    [x, 0],
  ];
  return {
    type: 'Feature',
    properties: { name },
    geometry: { type: 'Polygon', coordinates: [coordinates] },
  };
}

/** Four squares in a row. CA has no row, and CO is in a geojson properties layer. */
const [al, ak, ca, co] = ['AL', 'AK', 'CA', 'CO'].map(getSquare);

function getBoundary(
  ...features: Feature<Polygon, Properties>[]
): FeatureCollection<Polygon, Properties> {
  return { type: 'FeatureCollection', features };
}

interface Options {
  readonly boundary?: FeatureCollection<Polygon, Properties>;
  readonly data?: Row[];
  readonly isAttributeLayerEnabled?: boolean;
  readonly projection?: GeoProjection;
}

/** Layer 0 has the attribute data, layer 1 has CO, and layer 2 draws over AL without interactions. */
function getConfig({
  boundary = getBoundary(al, ak, ca, co),
  data = rows,
  isAttributeLayerEnabled = true,
  projection = geoEquirectangular(),
}: Options = {}): Config {
  return new VicGeographiesConfigBuilder<Row, Properties, Polygon>()
    .boundary(boundary)
    .projection(projection)
    .featureIndexAccessor((feature) => feature.properties.name)
    .attributeDataLayer((layer) =>
      layer
        .geographies([al, ak, ca])
        .data(data)
        .geographyIndexAccessor((d) => d.name)
        .enableEventActions(isAttributeLayerEnabled)
        .noBins((bins) =>
          bins
            .valueAccessor((d) => d.value)
            .domain([0, 10])
            .range(['white', 'red'])
            .nullColor('gray')
            .formatSpecifier('.1f')
        )
    )
    .geojsonPropertiesLayer((layer) =>
      layer.geographies([co]).fill('lime').enableEventActions(true)
    )
    .geojsonPropertiesLayer((layer) => layer.geographies([al]).fill('none'))
    .getConfig();
}

@Component({
  selector: 'vic-test-listened-geographies',
  template: `
    <vic-map-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (geographies(); as config) {
          <svg:g
            vic-primary-marks-geographies
            [config]="config"
            [actions]="actions()"
            (hoveredChange)="hovered.push($event)"
            (pinnedChange)="pinned.push($event)"
          />
        }
      </ng-container>
    </vic-map-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicChartModule, VicGeographiesModule],
})
class ListenedGeographiesComponent {
  /**
   * The chart area is 100 by 100 and starts at 20, 10. Four squares are 25px wide each, and
   *  are centered from top to bottom.
   */
  readonly chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(130)
    .maxHeight(120)
    .margin({ top: 10, right: 10, bottom: 10, left: 20 })
    .transitionDuration(0)
    .getConfig();
  readonly actions = signal<Action[]>([]);
  readonly external = signal<string | null | undefined>(null);
  readonly externalActions = signal<ExternalAction<string, Marks>[]>([]);
  readonly geographies = signal<Config | null>(null);
  readonly hovered: (Interaction | null)[] = [];
  readonly pinned: (Interaction | null)[] = [];
  readonly options = signal<HtmlTooltipConfig | undefined>(undefined);
}

/** Two marks that share a config, with no output that is listened to. */
@Component({
  selector: 'vic-test-unlistened-geographies',
  template: `
    <vic-map-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (geographies(); as config) {
          <svg:g vic-primary-marks-geographies [config]="config" />
          <svg:g
            vic-primary-marks-geographies
            [config]="config"
            [actions]="actions()"
            [external]="external()"
            [externalActions]="externalActions()"
          />
        }
      </ng-container>
    </vic-map-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicChartModule, VicGeographiesModule],
})
class UnlistenedGeographiesComponent extends ListenedGeographiesComponent {}

@Component({
  selector: 'vic-test-geographies-tooltip',
  template: `
    <div style="padding: 100px 0 0 100px">
      <vic-map-chart [config]="chartConfig">
        <ng-container svg-elements>
          @if (geographies(); as config) {
            <svg:g vic-primary-marks-geographies [config]="config" />
          }
        </ng-container>
        <ng-template
          [vicHtmlTooltip]="geographies()"
          [vicHtmlTooltipOptions]="options()"
          let-geography
        >
          <span>{{ geography.formatted.geography }}</span>
          <span>{{
            geography.datum ? geography.formatted.attribute : 'no data'
          }}</span>
          <i>{{ geography.feature.properties.name }}</i>
        </ng-template>
      </vic-map-chart>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicChartModule, VicGeographiesModule, VicHtmlTooltipModule],
})
class GeographiesTooltipComponent extends ListenedGeographiesComponent {}

/** Adds the marks to a chart that is already drawn, as in the specs of bars. */
function render(
  config: Config = getConfig(),
  type: Type<ListenedGeographiesComponent> = ListenedGeographiesComponent
): ComponentFixture<ListenedGeographiesComponent> {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  draw(fixture, config);
  return fixture;
}

function draw(
  fixture: ComponentFixture<ListenedGeographiesComponent>,
  config: Config | null
): void {
  fixture.componentInstance.geographies.set(config);
  fixture.detectChanges();
}

function getMarks(fixture: ComponentFixture<unknown>): Marks {
  return fixture.debugElement.query(By.directive(GeographiesComponent))
    .componentInstance;
}

/** Returns the path at an index of a layer, in the order of the layer's geographies. */
function getPath(parent: Element, layer: number, i: number): SVGPathElement {
  return getDefined(
    parent.querySelectorAll<SVGPathElement>(
      `.vic-geographies-layer-${layer} path`
    )[i]
  );
}

const MIDDLE: ChartPoint = { x: 70, y: 60 };

describe('interactions of geographies', () => {
  /** Returns the interaction with the pointer on a path. */
  function getAt(
    fixture: ComponentFixture<unknown>,
    layer: number,
    i: number
  ): Interaction | null {
    const path = getPath(fixture.nativeElement, layer, i);
    return getMarks(fixture).interactionAt(MIDDLE, path);
  }

  function expectBounds(interaction: Interaction | null, left: number): void {
    const { anchor, bounds } = getDefined(interaction);
    expect(bounds.x).toBeCloseTo(left, 1);
    expect(bounds.y).toBeCloseTo(47.5, 1);
    expect(bounds.width).toBeCloseTo(25, 1);
    expect(bounds.height).toBeCloseTo(25, 1);
    expect(anchor.x).toBeCloseTo(left + 12.5, 1);
    expect(anchor.y).toBeCloseTo(60, 1);
  }

  describe('what is reported', () => {
    it('describes the row and the geography', () => {
      const fixture = render();
      const path = getPath(fixture.nativeElement, 0, 1);
      dispatchAt('pointermove', path, MIDDLE);
      const hovered = getDefined(
        getInteractionService(fixture).hovered() as Interaction | null
      );
      expect(hovered.datum).toBe(rows[2]);
      expect(hovered.index).toBe(2);
      expect(hovered.values).toEqual({ attribute: 5, geography: 'AK' });
      expect(hovered.formatted).toEqual({ attribute: '5.0', geography: 'AK' });
      expect(hovered.color).toBe(getDefined(path.getAttribute('fill')));
      expect(hovered.config).toBe(getMarks(fixture).config);
      expect(hovered.element).toBe(path);
    });

    it('has the bounding box in the chart as its bounds, and the center of it as its anchor', () => {
      const fixture = render();
      expectBounds(getAt(fixture, 0, 0), 20);
      expectBounds(getAt(fixture, 0, 1), 45);
      expectBounds(getAt(fixture, 1, 0), 95);
    });

    it('has the geography alone as its group', () => {
      const { color, datum, formatted, group, index, values } = getDefined(
        getAt(render(), 0, 0)
      );
      expect(group).toEqual([{ color, datum, formatted, index, values }]);
    });

    it('has the feature of the geography, with or without a row, in both kinds of layers', () => {
      const fixture = render();
      expect(getAt(fixture, 0, 0)?.feature).toBe(al);
      const withoutRow = getDefined(getAt(fixture, 0, 2));
      expect(withoutRow.datum).toBeUndefined();
      expect(withoutRow.feature).toBe(ca);
      expect(getAt(fixture, 1, 0)?.feature).toBe(co);
      expect(getMarks(fixture).interactionFor(2)?.feature).toBe(ak);
      // Not compiled if the type of the properties is lost.
      const name: string = withoutRow.feature.properties.name;
      expect(name).toBe('CA');
    });

    it('has the category as its attribute with categorical bins', () => {
      const config = new VicGeographiesConfigBuilder<Row, Properties, Polygon>()
        .boundary(getBoundary(al))
        .projection(geoEquirectangular())
        .featureIndexAccessor((feature) => feature.properties.name)
        .attributeDataLayer((layer) =>
          layer
            .geographies([al])
            .data(rows)
            .geographyIndexAccessor((d) => d.name)
            .categoricalBins((bins) =>
              bins.valueAccessor((d) => (Number(d.value) > 6 ? 'high' : 'low'))
            )
        )
        .getConfig();
      const interaction = getAt(render(config), 0, 0);
      expect(interaction?.values.attribute).toBe('high');
      expect(interaction?.formatted.attribute).toBe('high');
    });

    it('has the missing value and an empty text for a row with no value', () => {
      const data = [{ name: 'AL', value: null }];
      const interaction = getDefined(getAt(render(getConfig({ data })), 0, 0));
      expect(interaction.datum).toBe(data[0]);
      expect(interaction.index).toBe(0);
      expect(interaction.values.attribute).toBeNull();
      expect(interaction.formatted.attribute).toBe('');
      expect(interaction.color).toBe('gray');
    });

    it('is null for a geography that is outside what the projection shows', () => {
      // `geoAlbersUsa` shows the United States only.
      const config = getConfig({ projection: geoAlbersUsa() });
      const fixture = render(config);
      expect(getAt(fixture, 0, 0)).toBeNull();
      expect(getMarks(fixture).interactionFor(0)).toBeNull();
    });

    it('is null while the geographies are not those of the config', () => {
      const fixture = render();
      const marks = getMarks(fixture);
      marks.config = { ...marks.config };
      expect(getAt(fixture, 0, 0)).toBeNull();
      expect(marks.interactionFor(0)).toBeNull();
      marks.drawMarks();
      expect(getAt(fixture, 0, 0)).not.toBeNull();
    });
  });

  describe('geographies without a row', () => {
    it('have no datum and a negative index of their own', () => {
      const fixture = render();
      const inDataLayer = getDefined(getAt(fixture, 0, 2));
      const inGeojsonLayer = getDefined(getAt(fixture, 1, 0));
      expect(inDataLayer.datum).toBeUndefined();
      expect(inDataLayer.values).toEqual({
        attribute: undefined,
        geography: 'CA',
      });
      expect(inDataLayer.formatted).toEqual({
        attribute: '',
        geography: 'CA',
      });
      expect(inDataLayer.color).toBe('gray');
      expect(inGeojsonLayer.datum).toBeUndefined();
      expect(inGeojsonLayer.formatted.geography).toBe('CO');
      expect(inGeojsonLayer.color).toBe('lime');
      expect(inDataLayer.index).toBeLessThan(0);
      expect(inGeojsonLayer.index).toBeLessThan(0);
      expect(inDataLayer.index).not.toBe(inGeojsonLayer.index);
    });

    it('are found again by their index', () => {
      const fixture = render();
      const marks = getMarks(fixture);
      [getAt(fixture, 1, 0), getAt(fixture, 0, 2)].forEach((interaction) =>
        expect(marks.interactionFor(getDefined(interaction).index)).toEqual(
          interaction
        )
      );
      expect(marks.interactionFor(-9)).toBeNull();
    });

    it('are each reported when the pointer moves from one to another', () => {
      const fixture = render();
      const { hovered } = fixture.componentInstance;
      [
        getPath(fixture.nativeElement, 0, 2),
        getPath(fixture.nativeElement, 1, 0),
      ].forEach((path) => {
        dispatchAt('pointermove', path, MIDDLE);
        fixture.detectChanges();
      });
      expect(hovered.map((item) => item?.formatted.geography)).toEqual([
        'CA',
        'CO',
      ]);
    });

    describe('while pinned', () => {
      let fixture: ComponentFixture<ListenedGeographiesComponent>;

      beforeEach(() => {
        fixture = render();
        // Gives CO an index before CA, so that the index is not the place on the map.
        getAt(fixture, 1, 0);
        const path = getPath(fixture.nativeElement, 0, 2);
        dispatchAt('pointermove', path, MIDDLE);
        const service = getInteractionService(fixture);
        service.pin(getDefined(service.hovered()));
      });

      const getPinned = () =>
        getInteractionService(fixture).pinned() as Interaction | null;

      it('stay pinned when they are drawn from a new config with other data', () => {
        const config = getConfig({ data: [{ name: 'AK', value: 1 }] });
        draw(fixture, config);
        expect(getPinned()?.config).toBe(config);
        expect(getPinned()?.formatted.geography).toBe('CA');
      });

      it('are unpinned when they get a row', () => {
        draw(fixture, getConfig({ data: [...rows, { name: 'CA', value: 1 }] }));
        expect(getPinned()).toBeNull();
      });
    });
  });

  describe('which geographies are reported', () => {
    it('does not include those of a layer without event actions', () => {
      const fixture = render();
      expect(getAt(fixture, 2, 0)).toBeNull();
      draw(fixture, getConfig({ isAttributeLayerEnabled: false }));
      expect(getAt(fixture, 0, 0)).toBeNull();
      expect(getMarks(fixture).interactionFor(0)).toBeNull();
      expect(getAt(fixture, 1, 0)).not.toBeNull();
    });

    it('needs the pointer to be on a geography of the marks', () => {
      const fixture = render();
      const marks = getMarks(fixture);
      expect(marks.interactionAt(MIDDLE, getChartSvg(fixture))).toBeNull();
      expect(marks.interactionAt(MIDDLE, null)).toBeNull();
    });

    it('does not find a row that is not on the map or not used', () => {
      const marks = getMarks(render());
      expect(marks.interactionFor(0)?.datum).toBe(rows[0]);
      [1, 3, 4].forEach((i) => expect(marks.interactionFor(i)).toBeNull());
    });
  });

  describeInteractiveMarks<ListenedGeographiesComponent>({
    marksType: GeographiesComponent,
    getElement: (marksElement, index) =>
      getPath(marksElement, 0, index === 0 ? 0 : 1),
    redraw: (fixture, isElsewhere) =>
      draw(
        fixture,
        getConfig(isElsewhere ? { boundary: getBoundary(al, ak) } : {})
      ),
    removeMarks: (fixture) => draw(fixture, null),
    renderListened: () => render(),
    renderTwo: () => render(undefined, UnlistenedGeographiesComponent),
    setActions: (fixture, actions) =>
      fixture.componentInstance.actions.set(actions),
    setExternal: (fixture, external, externalActions) => {
      fixture.componentInstance.external.set(external);
      fixture.componentInstance.externalActions.set(externalActions);
    },
  });

  describe('with a tooltip', () => {
    let fixture: ComponentFixture<ListenedGeographiesComponent>;
    const build = () => new VicHtmlTooltipConfigBuilder();
    const getPanel = () =>
      document.querySelector<HTMLElement>('.vic-html-tooltip-overlay');
    const getText = () => getPanel()?.textContent?.replace(/\s+/g, ' ').trim();

    beforeEach(() => {
      fixture = render(undefined, GeographiesTooltipComponent);
    });

    async function dispatch(
      type: 'click' | 'pointermove',
      path: SVGPathElement,
      point: ChartPoint
    ): Promise<void> {
      dispatchAt(type, path, point);
      await fixture.whenStable();
    }

    /** Expects the tooltip to be 2px above a point in the chart, and centered on it. */
    function expectAbove({ x, y }: ChartPoint): void {
      const svg = getChartSvg(fixture).getBoundingClientRect();
      const panel = getDefined(getPanel()).getBoundingClientRect();
      expect(panel.x + panel.width / 2 - svg.x).toBeCloseTo(x, 0);
      expect(panel.bottom - svg.y).toBeCloseTo(y - 2, 0);
    }

    it('shows geographies with and without a row, above their centers', async () => {
      await dispatch('pointermove', getPath(fixture.nativeElement, 0, 1), {
        x: 46,
        y: 50,
      });
      expect(getText()).toBe('AK5.0AK');
      expectAbove({ x: 57.5, y: 60 });
      await dispatch(
        'pointermove',
        getPath(fixture.nativeElement, 1, 0),
        MIDDLE
      );
      expect(getText()).toBe('COno dataCO');
      expectAbove({ x: 107.5, y: 60 });
    });

    // B-203
    it('follows the pointer with the pointer anchor', async () => {
      fixture.componentInstance.options.set(
        build().anchor('pointer').getConfig()
      );
      const path = getPath(fixture.nativeElement, 0, 1);
      await dispatch('pointermove', path, { x: 48, y: 50 });
      expectAbove({ x: 48, y: 50 });
      await dispatch('pointermove', path, { x: 66, y: 70 });
      expectAbove({ x: 66, y: 70 });
    });

    // B-203
    it('is at the click with the pointer anchor, if no pointer move came before', async () => {
      fixture.componentInstance.options.set(
        build().anchor('pointer').pinOnClick(true).getConfig()
      );
      await fixture.whenStable();
      const path = getPath(fixture.nativeElement, 0, 2);
      await dispatch('click', path, { x: 75, y: 65 });
      expect(getText()).toBe('CAno dataCA');
      expectAbove({ x: 75, y: 65 });
    });

    // B-203
    it('is above the center for a click that no pointer move came before', async () => {
      fixture.componentInstance.options.set(
        build().pinOnClick(true).getConfig()
      );
      await fixture.whenStable();
      const path = getPath(fixture.nativeElement, 0, 1);
      await dispatch('click', path, { x: 48, y: 50 });
      expect(getText()).toBe('AK5.0AK');
      expectAbove({ x: 57.5, y: 60 });
    });
  });
});
