import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  InjectionToken,
  input,
  untracked,
  OutputRef,
  ViewEncapsulation,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { Area, area, least, Line, line, select, sort, Transition } from 'd3';
import { Selection } from 'd3-selection';
import { XyChartScales } from '../charts/xy-chart/xy-chart-scales.service';
import { requirePosition } from '../core/types/scale';
import { DataValue } from '../core/types/values';
import { scaleFitsPosition } from '../data-dimensions/chart-position';
import {
  isSameChartMultiple,
  reportChartMultipleMistakes,
} from '../data-dimensions/ordinal/ordinal-chart-multiple/chart-multiple-datums';
import { connectInteractiveMarks } from '../interaction/connect-interactive-marks';
import { ExternalActionFor } from '../interaction/external-action';
import { MarkAction } from '../interaction/mark-action';
import { InteractiveMarks } from '../interaction/interactive-marks';
import { ChartPoint } from '../interaction/mark-record';
import {
  getGroup,
  UngroupedMarkRecord,
} from '../interaction/mark-record-parts';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { XyMarksScales } from '../marks/xy-marks/xy-marks';
import { VicXyPrimaryMarks } from '../marks/xy-marks/xy-primary-marks/xy-primary-marks';
import {
  LinesConfig,
  LineSeries,
  LinesMarkerDatum,
} from './config/lines-config';
import {
  getDataFromCategory,
  getLines,
  getLinesMarkerData,
  getLinesValueIndices,
} from './config/resolve-lines';
import {
  getIndicesAtSameX,
  getLinePointDescription,
  LinePointRecord,
} from './line-point-record';

export type LinesGroupSelection = Selection<
  SVGGElement,
  LinesGroupSelectionDatum,
  SVGGElement,
  unknown
>;

export type LinesGroupSelectionDatum = LineSeries;

export const LINES = new InjectionToken<LinesComponent<unknown>>(
  'LinesComponent'
);

type LinesSvgElements = 'g' | 'line' | 'area' | 'marker' | 'label';

interface LinesScales<Datum> extends XyMarksScales<
  DataValue | null | undefined,
  DataValue | null | undefined
> {
  color: LinesConfig<Datum>['color']['scale'];
}

@Component({
  selector: '[vic-primary-marks-lines]',
  template: '',
  styleUrls: ['./lines.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: VIC_PRIMARY_MARKS, useExisting: LinesComponent },
    { provide: LINES, useExisting: LinesComponent },
  ],
  host: {
    '[class]': 'config.spec.marksClass',
    '[attr.stroke-linecap]': 'config.spec.stroke.linecap',
    '[attr.stroke-linejoin]': 'config.spec.stroke.linejoin',
    '[attr.stroke-width]': 'config.spec.stroke.width',
    '[attr.stroke-opacity]': 'config.spec.stroke.opacity',
    '[style.mix-blend-mode]': 'config.spec.mixBlendMode',
    fill: 'none',
  },
})
export class LinesComponent<
  Datum,
  // The type of `external`. `any` lets an action name the component without it.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  TExternal = any,
>
  extends VicXyPrimaryMarks<Datum, LinesConfig<Datum>, LinesScales<Datum>>
  implements InteractiveMarks<LinePointRecord<Datum>>
{
  /** What happens to the lines while a point of one of them is hovered or pinned. */
  readonly actions = input<
    readonly MarkAction<LinePointRecord<Datum>, NoInfer<this>>[]
  >([]);
  /**
   * A piece of state from outside the chart that changes how the lines look, for example, which
   *  legend entry is hovered. `externalActions` say what it does. Null or undefined does nothing.
   */
  readonly external = input<TExternal | null | undefined>();
  /** What happens to the lines while `external` has a value. */
  readonly externalActions = input<
    readonly ExternalActionFor<TExternal, this>[]
  >([]);
  private readonly connection = connectInteractiveMarks<
    LinePointRecord<Datum>,
    this,
    TExternal
  >(this, {
    actions: this.actions,
    external: this.external,
    externalActions: this.externalActions,
  });
  /**
   * Emits the record of the hovered point, which is the one that is closest to the pointer, or
   *  null when no point is close enough. Emits again for the same point if the lines are drawn
   *  while it is hovered.
   */
  readonly hoveredMarkChange: OutputRef<LinePointRecord<Datum> | null> =
    outputFromObservable(this.connection.hoveredMarkChange$);
  /**
   * Emits the record of the pinned point, or null when no point of these lines is pinned. Emits
   *  again for the same point if the lines are drawn while it is pinned.
   */
  readonly pinnedMarkChange: OutputRef<LinePointRecord<Datum> | null> =
    outputFromObservable(this.connection.pinnedMarkChange$);
  line: Line<number>;
  lineArea: Area<number>;
  lineGroups: LinesGroupSelection;
  lineLabelsRef: ElementRef<SVGSVGElement>;
  markerIndexAttr = 'index';
  /** The config and scales of the last draw, which the lines in the DOM were made from. */
  private drawnFrom: Pick<this, 'config' | 'scales'> | undefined;
  protected elRef = inject<ElementRef<SVGGElement>>(ElementRef);

  /**
   * The config and chart value that `valueIndices` and `lines` were found for, with what was
   *  found.
   */
  private datumsFrom:
    | {
        readonly config: LinesConfig<Datum>;
        readonly multiple: DataValue | undefined;
        readonly valueIndices: readonly number[];
        readonly lines: readonly LineSeries[];
      }
    | undefined;

  constructor() {
    super();
    this.redrawWhenChartMultipleChanges();
  }

  /**
   * The indices of the datums of this chart whose category is in the color domain. Some may have
   *  no x or y value, and are not drawn. Indices are indices into the config's data.
   *
   * With a `multiples` dimension, the datums of this chart are those whose `multiples` value is
   *  the chart's `[multiple]`. With none, they are all of the data.
   */
  get valueIndices(): readonly number[] {
    return this.getDatums().valueIndices;
  }

  /**
   * The lines that this component draws: one for each category that has a datum among the
   *  chart's datums with both an x and a y value.
   */
  get lines(): readonly LineSeries[] {
    return this.getDatums().lines;
  }

  /**
   * Finds the datums of this chart once for each config and chart value, and keeps them while
   *  both are the same.
   */
  private getDatums(): NonNullable<typeof this.datumsFrom> {
    const { config } = this;
    const multiple = untracked(this.chartScales.multiple);
    if (
      this.datumsFrom?.config !== config ||
      !isSameChartMultiple(this.datumsFrom.multiple, multiple)
    ) {
      reportChartMultipleMistakes('LinesComponent', config.multiples, multiple);
      this.datumsFrom = {
        config,
        multiple,
        valueIndices: getLinesValueIndices(config, multiple),
        lines: getLines(config, multiple),
      };
    }
    return this.datumsFrom;
  }

  get class(): Record<LinesSvgElements, string> {
    return {
      g: this.config.spec.marksClass + '-group',
      line: this.config.spec.marksClass + '-line',
      area: this.config.spec.marksClass + '-area',
      marker: this.config.spec.marksClass + '-marker',
      label: this.config.spec.marksClass + '-label',
    };
  }

  setChartScalesFromRanges(useTransition: boolean): void {
    const x = this.config.x.scaleForRange(this.ranges.x);
    const y = this.config.y.scaleForRange(this.ranges.y);
    this.chartScales.updateScales({
      x,
      y,
      kinds: { x: this.config.x.kind, y: this.config.y.kind },
      useTransition,
    });
  }

  protected getMarksScales(scales: XyChartScales): LinesScales<Datum> {
    return { ...scales, color: this.config.color.scale };
  }

  protected scalesFitConfig(): boolean {
    return (
      scaleFitsPosition(this.scales.x, this.config.x) &&
      scaleFitsPosition(this.scales.y, this.config.y)
    );
  }

  drawMarks(): void {
    this.setLine();
    const transitionDuration = this.getTransitionDuration();
    this.drawLines(transitionDuration);
    if (this.config.spec.areaFills) {
      this.setAreaFunction();
      this.drawAreaFills(transitionDuration);
    }
    if (this.config.spec.pointMarkers) {
      this.drawPointMarkers(transitionDuration);
    }
    if (this.config.spec.labelLines) {
      this.drawLineLabels();
    }
    this.drawnFrom = { config: this.config, scales: this.scales };
    this.connection.marksDrawn();
  }

  setLine(): void {
    this.line = line<number>()
      .curve(this.config.spec.curve)
      .x((i) => this.getX(i))
      .y((i) => this.getY(i));
  }

  setAreaFunction(): void {
    this.lineArea = area<number>()
      .curve(this.config.spec.curve)
      .x((i) => this.getX(i))
      .y0(() => requirePosition(this.scales.y, 0, 'Lines'))
      .y1((i) => this.getY(i));
  }

  /** The x position of the point for the datum at an index in `lines`. */
  private getX(i: number): number {
    return requirePosition(this.scales.x, this.config.x.values[i], 'Lines');
  }

  /** The y position of the point for the datum at an index in `lines`. */
  private getY(i: number): number {
    return requirePosition(this.scales.y, this.config.y.values[i], 'Lines');
  }

  drawLines(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.lineGroups = select(this.elRef.nativeElement)
      .selectAll<SVGGElement, LinesGroupSelectionDatum>(`.${this.class.g}`)
      .data<LinesGroupSelectionDatum>(this.lines, ([category]) => category)
      .join(
        (enter) => enter.append('g').attr('class', this.class.g),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (update) => update.transition(t as any),
        (exit) => exit.remove()
      );

    this.lineGroups
      .selectAll<SVGPathElement, LinesGroupSelectionDatum>(
        `.${this.class.line}`
      )
      .data<LinesGroupSelectionDatum>((d) => [d])
      .join(
        (enter) =>
          enter
            .append('path')
            .attr('class', ([category], i) => this.getLineClass(category, i))
            .attr('stroke', ([category]) => this.scales.color(category))
            .attr('stroke-dasharray', this.config.spec.stroke.dasharray)
            .attr('stroke-linecap', this.config.spec.stroke.linecap)
            .attr('stroke-linejoin', this.config.spec.stroke.linejoin)
            .attr('stroke-width', this.config.spec.stroke.width)
            .attr('d', ([, lineData]) => this.line(lineData)),
        (update) =>
          update
            .attr('class', ([category], i) => this.getLineClass(category, i))
            .attr('stroke', ([category]) => this.scales.color(category))
            .attr('stroke-dasharray', this.config.spec.stroke.dasharray)
            .attr('stroke-linecap', this.config.spec.stroke.linecap)
            .attr('stroke-linejoin', this.config.spec.stroke.linejoin)
            .attr('stroke-width', this.config.spec.stroke.width)
            .call((update) =>
              update
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                .transition(t as any)
                .attr('d', ([, lineData]) => this.line(lineData))
            ),
        (exit) => exit.remove()
      );
  }

  private getLineClass(category: string, i: number): string {
    const [firstDatum] = getDataFromCategory(this.config, this.lines, category);
    return `${this.class.line} ${this.config.spec.datumClass(firstDatum, i)}`.trim();
  }

  drawAreaFills(transitionDuration: number): void {
    const { areaFills } = this.config.spec;
    if (!areaFills) {
      return;
    }
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.lineGroups
      .selectAll<SVGPathElement, LinesGroupSelectionDatum>(
        `.${this.class.area}`
      )
      .data<LinesGroupSelectionDatum>((d) => [d])
      .join(
        (enter) =>
          enter
            .append('path')
            .attr('class', this.class.area)
            .attr('fill', ([category, indices]) =>
              this.getAreaFill(category, indices)
            )
            .attr('opacity', areaFills.opacity)
            .attr('d', ([, lineData]) => this.lineArea(lineData))
            .attr('display', ([category]) =>
              areaFills.display(category) ? null : 'none'
            ),
        (update) =>
          update
            .attr('fill', ([category, indices]) =>
              this.getAreaFill(category, indices)
            )
            .attr('opacity', areaFills.opacity)
            .call((update) =>
              update
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                .transition(t as any)
                .attr('d', ([, lineData]) => this.lineArea(lineData))
            )
            .attr('display', ([category]) =>
              areaFills.display(category) ? null : 'none'
            ),
        (exit) => exit.remove()
      );
  }

  /** Returns null if the line has custom area fills and none of them applies to it. */
  getAreaFill(
    category: string,
    lineDataIndices: readonly number[]
  ): string | null {
    const { areaFills } = this.config.spec;
    const firstPointInLine = this.config.spec.data[lineDataIndices[0]];
    if (areaFills?.customFills) {
      const fillDef = areaFills.customFills.find((def) =>
        def.shouldApply(firstPointInLine)
      );
      if (fillDef) {
        return `url(#${fillDef.defId})`;
      } else {
        return null;
      }
    }
    if (areaFills?.color) {
      return areaFills.color(firstPointInLine);
    }
    return this.scales.color(category);
  }

  drawPointMarkers(transitionDuration: number): void {
    const { pointMarkers } = this.config.spec;
    if (!pointMarkers) {
      return;
    }
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.lineGroups
      .selectAll<SVGCircleElement, LinesMarkerDatum>(`.${this.class.marker}`)
      .data<LinesMarkerDatum>(([, indices]) =>
        getLinesMarkerData(this.config, pointMarkers, indices)
      )
      .join(
        (enter) =>
          enter
            .append('circle')
            .attr('class', (d) =>
              `${this.class.marker} ${pointMarkers.datumClass(this.config.spec.data[d.index], d.index)}`.trim()
            )
            .attr(this.markerIndexAttr, (d) => d.index)
            .attr('cx', (d) => this.getX(d.index))
            .attr('cy', (d) => this.getY(d.index))
            .attr('r', pointMarkers.radius)
            .attr('fill', (d) =>
              this.scales.color(this.config.color.values[d.index])
            )
            .style('display', (d) => d.display),
        (update) =>
          update
            .attr('fill', (d) =>
              this.scales.color(this.config.color.values[d.index])
            )
            .call((update) =>
              update
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                .transition(t as any)
                .attr('cx', (d) => this.getX(d.index))
                .attr('cy', (d) => this.getY(d.index))
            ),
        (exit) => exit.remove()
      );
  }

  drawLineLabels(): void {
    // TODO: make more flexible (or its own element? currently this only puts labels on the right side of the chart
    this.lineGroups
      .selectAll(`.${this.class.label}`)
      .data(([category, indices]) => {
        return [
          {
            category,
            index: indices[indices.length - 1],
          },
        ];
      })
      .join(
        (enter) =>
          enter
            .append('text')
            .attr('class', this.class.label)
            .attr('text-anchor', 'end')
            .attr('fill', (d) =>
              this.scales.color(this.config.color.values[d.index])
            )
            .attr('x', (d) => `${this.getX(d.index) - 4}px`)
            .attr('y', (d) => `${this.getY(d.index) - 12}px`)
            .text((d) => this.config.spec.lineLabelsFormat(d.category)),
        (update) =>
          update
            .attr('fill', (d) =>
              this.scales.color(this.config.color.values[d.index])
            )
            .attr('x', (d) => `${this.getX(d.index) - 4}px`)
            .attr('y', (d) => `${this.getY(d.index) - 12}px`)
            .text((d) => this.config.spec.lineLabelsFormat(d.category)),
        (exit) => exit.remove()
      );
  }

  /**
   * Returns the record of the point that is closest to the pointer, if it is closer
   *  than the `pointerDetectionRadius` of the config. A radius of 0 sets no limit. Returns null
   *  if the pointer is not inside the area between the axes.
   */
  markRecordAt(pointer: ChartPoint): LinePointRecord<Datum> | null {
    if (!this.isDrawn() || !this.isInChartArea(pointer)) return null;
    const index = this.getClosestIndex(pointer);
    if (index === undefined) return null;
    const { pointerDetectionRadius } = this.config.spec;
    return !pointerDetectionRadius ||
      this.getDistance(index, pointer) < pointerDetectionRadius
      ? this.markRecordFor(index)
      : null;
  }

  markRecordFor(index: number): LinePointRecord<Datum> | null {
    if (
      !this.isDrawn() ||
      !this.lines.some(([, indices]) => indices.includes(index))
    ) {
      return null;
    }
    const group = getGroup<LinePointRecord<Datum>>(
      getIndicesAtSameX(this.config, this.lines, index).map((i) =>
        this.getUngroupedRecord(i)
      )
    );
    return group.find((record) => record.index === index) ?? null;
  }

  private getUngroupedRecord(
    index: number
  ): UngroupedMarkRecord<LinePointRecord<Datum>> {
    const anchor: ChartPoint = { x: this.getX(index), y: this.getY(index) };
    return {
      ...getLinePointDescription(this.config, index),
      anchor,
      bounds: { ...anchor, height: 0, width: 0 },
      config: this.config,
      element: this.getMarker(index),
    };
  }

  /**
   * Whether the lines in the DOM were drawn from the current config and scales. They are not
   *  before the first draw, or if the chart's scales do not fit the config.
   */
  private isDrawn(): boolean {
    return (
      this.drawnFrom !== undefined &&
      this.drawnFrom.config === this.config &&
      this.drawnFrom.scales === this.scales
    );
  }

  private isInChartArea({ x, y }: ChartPoint): boolean {
    const { ranges } = this;
    return (
      x > ranges.x[0] && x < ranges.x[1] && y > ranges.y[1] && y < ranges.y[0]
    );
  }

  /** Returns undefined if no point is drawn. */
  private getClosestIndex(pointer: ChartPoint): number | undefined {
    // In data order, so that if two points are equally close, the first in the data is chosen.
    const drawnIndices = sort(this.lines.flatMap(([, i]) => i));
    return least(drawnIndices, (i) => this.getDistance(i, pointer));
  }

  private getDistance(index: number, { x, y }: ChartPoint): number {
    return Math.hypot(this.getX(index) - x, this.getY(index) - y);
  }

  /** Returns the marker of a point, whether or not it is displayed, or null if there is none. */
  private getMarker(index: number): SVGCircleElement | null {
    // Without point markers in the config, the markers of an earlier config can be in the DOM.
    if (!this.config.spec.pointMarkers) return null;
    return this.lineGroups
      .filter(([category]) => category === this.config.color.values[index])
      .selectAll<SVGCircleElement, LinesMarkerDatum>(`.${this.class.marker}`)
      .filter((d) => d.index === index)
      .node();
  }
}
