import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  InjectionToken,
  input,
  OutputRef,
  ViewEncapsulation,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { GeoPath, geoPath, GeoProjection, select } from 'd3';
import { Selection } from 'd3-selection';
import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { BehaviorSubject, filter, Observable } from 'rxjs';
import { requireLayoutValue } from '../charts/chart/require-layout-value';
import { connectInteractiveMark } from '../interaction/connect-interactive-mark';
import { ExternalActionFor } from '../interaction/external-action';
import { InteractionAction } from '../interaction/interaction-action';
import { InteractiveMark } from '../interaction/interactive-mark';
import { ChartPoint } from '../interaction/mark-interaction';
import { MapPrimaryMarks } from '../marks/map-marks/map-primary-marks/map-primary-marks';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import {
  GeographiesConfig,
  ResolvedGeographiesLayer,
} from './config/geographies-config';
import {
  GeographiesLabels,
  getGeographyLabelColor,
  getGeographyLabelFontWeight,
} from './config/layers/labels/geographies-labels';
import { GeographiesFeature } from './geographies-feature';
import {
  GeographiesInteraction,
  getGeographiesInteractionDatum,
} from './geographies-interaction';

export type LayersGroup = Selection<SVGGElement, unknown, null, undefined>;

export const GEOGRAPHIES = new InjectionToken<GeographiesComponent<unknown>>(
  'GeographiesComponent'
);

export type GeographiesSvgElement = 'layer' | 'g' | 'feature' | 'label';

@Component({
  selector: '[vic-primary-marks-geographies]',
  templateUrl: './geographies.component.html',
  styleUrls: ['./geographies.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: VIC_PRIMARY_MARKS, useExisting: GeographiesComponent },
    {
      provide: GEOGRAPHIES,
      useExisting: GeographiesComponent,
    },
  ],
  host: {
    '[class]': 'config.spec.marksClass',
    '[style.mix-blend-mode]': 'config.spec.mixBlendMode',
  },
})
export class GeographiesComponent<
  Datum,
  TProperties extends GeoJsonProperties = GeoJsonProperties,
  TGeometry extends Geometry = MultiPolygon | Polygon,
  // The type of `external`. `any` lets an action name the component without it.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  TExternal = any,
>
  extends MapPrimaryMarks<
    Datum,
    GeographiesConfig<Datum, TProperties, TGeometry>
  >
  implements InteractiveMark<GeographiesInteraction<Datum>>
{
  /** What happens to the geographies while one of them is hovered or pinned. */
  readonly actions = input<
    readonly InteractionAction<GeographiesInteraction<Datum>, NoInfer<this>>[]
  >([]);
  /**
   * A piece of state from outside the chart that changes how the geographies look, for example, which
   *  legend entry is hovered. `externalActions` say what it does. Null or undefined does nothing.
   */
  readonly external = input<TExternal | null | undefined>();
  /** What happens to the geographies while `external` has a value. */
  readonly externalActions = input<
    readonly ExternalActionFor<TExternal, this>[]
  >([]);
  private readonly interactions = connectInteractiveMark<
    GeographiesInteraction<Datum>,
    this,
    TExternal
  >(this, {
    actions: this.actions,
    external: this.external,
    externalActions: this.externalActions,
  });
  /**
   * Emits the interaction of the geography that the pointer is on, or null when it leaves.
   *  Emits again for the same geography if the geographies are drawn while it is hovered. Only
   *  geographies of layers with `enableEventActions` are reported.
   */
  readonly hoveredChange: OutputRef<GeographiesInteraction<Datum> | null> =
    outputFromObservable(this.interactions.hoveredChange$);
  /**
   * Emits the interaction of the geography that is pinned, or null when none of these
   *  geographies is. Emits again for the same geography if the geographies are drawn while it
   *  is pinned.
   */
  readonly pinnedChange: OutputRef<GeographiesInteraction<Datum> | null> =
    outputFromObservable(this.interactions.pinnedChange$);
  projection: GeoProjection;
  path: GeoPath;
  /** Null until the geographies are first drawn. */
  pathsByLayer = new BehaviorSubject<
    | Selection<
        SVGPathElement,
        GeographiesFeature<TProperties, TGeometry>,
        SVGGElement,
        GeographiesFeature<TProperties, TGeometry>
      >[]
    | null
  >(null);
  pathsByLayer$: Observable<
    Selection<
      SVGPathElement,
      GeographiesFeature<TProperties, TGeometry>,
      SVGGElement,
      GeographiesFeature<TProperties, TGeometry>
    >[]
  > = this.pathsByLayer.asObservable().pipe(filter((d) => d !== null));
  /** The config and path generator of the last draw, which the geographies in the DOM were made from. */
  private drawnFrom: Pick<this, 'config' | 'path'> | undefined;
  /**
   * The geographies without a row of data that have been given an index. The place of a geography
   *  here gives its index, so that it has the same index in every config.
   */
  private readonly withoutRow: {
    readonly geography: string;
    readonly layerId: number;
  }[] = [];
  public elRef = inject<ElementRef<SVGGElement>>(ElementRef);

  get class(): Record<GeographiesSvgElement, string> {
    return {
      layer: this.config.spec.marksClass + '-layer',
      g: this.config.spec.marksClass + '-group',
      feature: this.config.spec.marksClass + '-feature',
      label: this.config.spec.marksClass + '-label',
    };
  }

  override initFromConfig(): void {
    this.setChartScalesFromRanges();
    if (this.config.attributeDataLayer) {
      this.updateChartAttributeProperties();
    } else {
      this.drawMarks();
    }
  }

  setChartScalesFromRanges(): void {
    this.setProjection();
    this.setPath();
  }

  setProjection(): void {
    this.projection = this.config.spec.projection.fitSize(
      [
        this.ranges.x[1] - this.ranges.x[0],
        this.ranges.y[0] - this.ranges.y[1],
      ],
      this.config.spec.boundary
    );
  }

  setPath(): void {
    this.path = geoPath().projection(this.projection);
  }

  updateChartAttributeProperties(): void {
    if (!this.config.attributeDataLayer) {
      return;
    }
    const { attributeDimension } = this.config.attributeDataLayer;
    this.chartScales.updateAttributeProperties({
      scale: attributeDimension.scale,
      config: attributeDimension,
    });
  }

  drawMarks(): void {
    const transitionDuration = this.getTransitionDuration();
    this.drawMap(transitionDuration);
    this.updateGeographyElements();
    this.drawnFrom = { config: this.config, path: this.path };
    this.interactions.markDrawn();
  }

  drawMap(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      .duration(transitionDuration);
    this.drawLayers(t);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  drawLayers(t: any): void {
    const { left, top } = requireLayoutValue(this.layout.margin(), 'margin');
    const layerGroup = select(this.elRef.nativeElement)
      .style('transform', `translate(${left}px, ${top}px)`)
      .selectAll<
        SVGGElement,
        ResolvedGeographiesLayer<Datum, TProperties, TGeometry>
      >(`.${this.class.layer}`)
      .data<ResolvedGeographiesLayer<Datum, TProperties, TGeometry>>(
        this.config.layers,
        (layer) => layer.id
      )
      .join(
        (enter) =>
          enter
            .append('g')
            .attr(
              'class',
              (layer) =>
                `${this.class.layer} ${this.class.layer}-${layer.id} ${layer.spec.marksClass}`
            ),
        (update) => update,
        (exit) => exit.remove()
      );

    this.config.layers.forEach((layer) => {
      const geographyGroup = layerGroup
        .filter((d) => d.id === layer.id)
        .selectAll<SVGGElement, GeographiesFeature<TProperties, TGeometry>>(
          `.${this.class.g}`
        )
        .data<GeographiesFeature<TProperties, TGeometry>>(
          (d) => d.spec.geographies,
          (d) => this.config.spec.featureIndexAccessor(d)
        )
        .join('g')
        .attr('class', (d) =>
          `${this.class.g} ${layer.spec.featureClass(d.properties)}`.trim()
        );

      geographyGroup
        .selectAll<SVGPathElement, GeographiesFeature<TProperties, TGeometry>>(
          `.${this.class.feature}`
        )
        .data<GeographiesFeature<TProperties, TGeometry>>(
          (d) => [d],
          (d) => this.config.spec.featureIndexAccessor(d)
        )
        .join(
          (enter) =>
            enter
              .append('path')
              .attr('d', (feature) => this.path(feature))
              .attr('class', this.class.feature)
              // layer-index is used on event directives
              .attr('data-layer-index', layer.id)
              .attr('stroke', layer.spec.stroke.color ?? null)
              .attr('stroke-dasharray', layer.spec.stroke.dasharray)
              .attr('stroke-linecap', layer.spec.stroke.linecap)
              .attr('stroke-linejoin', layer.spec.stroke.linejoin)
              .attr('stroke-opacity', layer.spec.stroke.opacity)
              .attr('stroke-width', layer.spec.stroke.width)
              .attr('fill', (feature) => layer.fill(feature)),
          (update) =>
            update.call((update) =>
              update
                .attr('d', (feature) => this.path(feature))
                .attr('class', this.class.feature)
                .attr('data-layer-index', layer.id)
                .transition(t)
                .attr('fill', (feature) => layer.fill(feature))
                .attr('stroke', layer.spec.stroke.color ?? null)
                .attr('stroke-dasharray', layer.spec.stroke.dasharray)
                .attr('stroke-linecap', layer.spec.stroke.linecap)
                .attr('stroke-linejoin', layer.spec.stroke.linejoin)
                .attr('stroke-opacity', layer.spec.stroke.opacity)
                .attr('stroke-width', layer.spec.stroke.width)
            ),
          (exit) => exit.remove()
        );

      const labels = layer.spec.labels;
      if (labels) {
        geographyGroup
          .filter((feature) => labels.display(labels.valueAccessor(feature)))
          .selectAll<
            SVGTextElement,
            GeographiesFeature<TProperties, TGeometry>
          >(`.${this.class.label}`)
          .data<GeographiesFeature<TProperties, TGeometry>>(
            (d) => [d],
            (d) => this.config.spec.featureIndexAccessor(d)
          )
          .join(
            (enter) =>
              enter
                .append('text')
                .attr('class', this.class.label)
                // layer-index is used on event directives
                .attr('data-layer-index', layer.id)
                .attr('text-anchor', labels.textAnchor)
                .attr('alignment-baseline', labels.alignmentBaseline)
                .attr('dominant-baseline', labels.dominantBaseline)
                .style('cursor', labels.cursor)
                .attr('pointer-events', labels.pointerEvents)
                .text((feature) => labels.valueAccessor(feature))
                .attr(
                  'x',
                  (feature) => this.getLabelPosition(feature, labels).x
                )
                .attr(
                  'y',
                  (feature) => this.getLabelPosition(feature, labels).y
                )
                .attr('font-size', labels.fontScale(this.ranges.x[1]))
                .attr('fill', (feature) =>
                  getGeographyLabelColor(labels.color, layer.fill(feature))
                )
                .attr('font-weight', (feature) =>
                  getGeographyLabelFontWeight(
                    labels.fontWeight,
                    labels.color,
                    layer.fill(feature)
                  )
                ),
            (update) =>
              update.call((update) =>
                update
                  .text((feature) => labels.valueAccessor(feature))
                  .attr(
                    'y',
                    (feature) => this.getLabelPosition(feature, labels).y
                  )
                  .attr(
                    'x',
                    (feature) => this.getLabelPosition(feature, labels).x
                  )
                  .attr('font-size', labels.fontScale(this.ranges.x[1]))
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  .transition(t as any)
                  .attr('fill', (feature) =>
                    getGeographyLabelColor(labels.color, layer.fill(feature))
                  )
                  .attr('font-weight', (feature) =>
                    getGeographyLabelFontWeight(
                      labels.fontWeight,
                      labels.color,
                      layer.fill(feature)
                    )
                  )
              ),
            (exit) => exit.remove()
          );
      }
    });
  }

  getLabelPosition(
    d: GeographiesFeature<TProperties, TGeometry>,
    labels: GeographiesLabels<TProperties, TGeometry>
  ): { x: number; y: number } {
    if (!this.path || !this.projection) return { x: 0, y: 0 };
    return labels.position(d, this.path, this.projection);
  }

  /** Returns null if the target is not a geography of a layer with `enableEventActions`. */
  interactionAt(
    _pointer: ChartPoint,
    target: Element | null
  ): GeographiesInteraction<Datum> | null {
    if (!target || !this.isDrawn()) return null;
    for (const layer of this.config.layers) {
      const path = this.getInteractivePaths(layer).find(
        (path) => path === target
      );
      if (path) return this.getInteraction(layer, path);
    }
    return null;
  }

  /**
   * @param index The index of a row in the data of the attribute data layer, or the negative
   *  index that this component reported for a geography without a row.
   */
  interactionFor(index: number): GeographiesInteraction<Datum> | null {
    if (!this.isDrawn()) return null;
    const layer =
      index < 0
        ? this.config.layers[this.withoutRow[-index - 1]?.layerId]
        : this.config.attributeDataLayer;
    if (!layer) return null;
    const path = this.getInteractivePaths(layer).find(
      (path) => this.getIndex(layer, getFeature(path)) === index
    );
    return path ? this.getInteraction(layer, path) : null;
  }

  /** Returns null for a geography that is outside what the projection shows. */
  private getInteraction(
    layer: ResolvedGeographiesLayer<Datum, TProperties, TGeometry>,
    path: SVGPathElement
  ): GeographiesInteraction<Datum> | null {
    const feature: GeographiesFeature<TProperties, TGeometry> =
      getFeature(path);
    const [[x0, y0], [x1, y1]] = this.path.bounds(feature);
    if (![x0, y0, x1, y1].every(Number.isFinite)) return null;
    // The geographies are drawn in a group that is moved by the margin.
    const { left, top } = requireLayoutValue(this.layout.margin(), 'margin');
    const bounds = {
      height: y1 - y0,
      width: x1 - x0,
      x: left + x0,
      y: top + y0,
    };
    const datum = getGeographiesInteractionDatum(
      layer,
      feature,
      this.getIndex(layer, feature)
    );
    return {
      ...datum,
      anchor: {
        x: bounds.x + bounds.width / 2,
        y: bounds.y + bounds.height / 2,
      },
      bounds,
      config: this.config,
      element: path,
      group: [datum],
    };
  }

  /**
   * Whether the geographies in the DOM were drawn from the current config and at the current
   *  size. They are not before the first draw.
   */
  private isDrawn(): boolean {
    return (
      this.drawnFrom !== undefined &&
      this.drawnFrom.config === this.config &&
      this.drawnFrom.path === this.path
    );
  }

  /** Returns the paths of a layer, or none if the layer does not take part in interactions. */
  private getInteractivePaths(
    layer: ResolvedGeographiesLayer<Datum, TProperties, TGeometry>
  ): SVGPathElement[] {
    return layer.spec.enableEventActions
      ? select(this.elRef.nativeElement)
          .selectAll<SVGPathElement, unknown>(
            `.${this.class.layer}-${layer.id} .${this.class.feature}`
          )
          .nodes()
      : [];
  }

  /** Returns the index of a geography's row, or a negative index if it has none. */
  private getIndex(
    layer: ResolvedGeographiesLayer<Datum, TProperties, TGeometry>,
    feature: GeographiesFeature<TProperties, TGeometry>
  ): number {
    const geography = this.config.spec.featureIndexAccessor(feature);
    if (
      layer.kind === 'attributeData' &&
      layer.datumByGeography.has(geography)
    ) {
      return layer.spec.data.indexOf(
        layer.datumByGeography.get(geography) as Datum
      );
    }
    const i = this.withoutRow.findIndex(
      (other) => other.geography === geography && other.layerId === layer.id
    );
    return i === -1
      ? -this.withoutRow.push({ geography, layerId: layer.id })
      : -i - 1;
  }

  updateGeographyElements(): void {
    const pathsByLayer = this.config.layers.reduce(
      (paths, layer, i) => {
        if (layer.spec.enableEventActions) {
          paths.push(
            select(this.elRef.nativeElement).selectAll(
              `.${this.class.layer}-${i} .${this.class.feature}`
            )
          );
        }
        return paths;
      },
      [] as Selection<
        SVGPathElement,
        GeographiesFeature<TProperties, TGeometry>,
        SVGGElement,
        GeographiesFeature<TProperties, TGeometry>
      >[]
    );
    this.pathsByLayer.next(pathsByLayer);
  }
}

/** Returns the feature that a path is drawn from. */
function getFeature<
  TProperties extends GeoJsonProperties,
  TGeometry extends Geometry,
>(path: SVGPathElement): GeographiesFeature<TProperties, TGeometry> {
  return select<SVGPathElement, GeographiesFeature<TProperties, TGeometry>>(
    path
  ).datum();
}
