import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  InjectionToken,
  ViewEncapsulation,
} from '@angular/core';
import { GeoPath, geoPath, GeoProjection, select } from 'd3';
import { Selection } from 'd3-selection';
import { GeoJsonProperties, Geometry, MultiPolygon, Polygon } from 'geojson';
import { BehaviorSubject, filter, Observable } from 'rxjs';
import { requireLayoutValue } from '../charts/chart/require-layout-value';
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
> extends MapPrimaryMarks<
  Datum,
  GeographiesConfig<Datum, TProperties, TGeometry>
> {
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
