import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  InjectionToken,
  ViewEncapsulation,
} from '@angular/core';
import { Area, area, Line, line, select, Transition } from 'd3';
import { Selection } from 'd3-selection';
import { BehaviorSubject, filter } from 'rxjs';
import { requireLayoutValue } from '../charts/chart/require-layout-value';
import { XyChartScales } from '../charts/xy-chart/xy-chart-scales.service';
import { requirePosition } from '../core/types/scale';
import { DataValue } from '../core/types/values';
import {
  formatPositionValue,
  scaleFitsPosition,
} from '../data-dimensions/chart-position';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { XyMarkScales } from '../marks/xy-marks/xy-marks';
import { VicXyPrimaryMarks } from '../marks/xy-marks/xy-primary-marks/xy-primary-marks';
import {
  LinesConfig,
  LineSeries,
  LinesMarkerDatum,
} from './config/lines-config';
import {
  getDataFromCategory,
  getLinesMarkerData,
} from './config/resolve-lines';
import { LinesInteractionOutput } from './events/lines-interaction-output';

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

export interface LinesTooltipDatum<Datum> {
  datum: Datum;
  color: string;
  values: {
    x: string;
    y: string;
    strokeColor: string;
  };
}

type LinesSvgElements = 'g' | 'line' | 'area' | 'marker' | 'label';

export type MarkerSelection = Selection<
  SVGCircleElement,
  LinesMarkerDatum,
  SVGGElement,
  LinesGroupSelectionDatum
>;

interface LinesScales<Datum> extends XyMarkScales<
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
export class LinesComponent<Datum> extends VicXyPrimaryMarks<
  Datum,
  LinesConfig<Datum>,
  LinesScales<Datum>
> {
  line: Line<number>;
  lineArea: Area<number>;
  lineGroups: LinesGroupSelection;
  lineLabelsRef: ElementRef<SVGSVGElement>;
  markerIndexAttr = 'index';
  /** Null until the markers are first drawn. */
  markers = new BehaviorSubject<MarkerSelection | null>(null);
  markers$ = this.markers.asObservable().pipe(filter((d) => d !== null));
  protected elRef = inject<ElementRef<SVGGElement>>(ElementRef);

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

  protected getMarkScales(scales: XyChartScales): LinesScales<Datum> {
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
      this.updateMarkerElements();
    }
    if (this.config.spec.labelLines) {
      this.drawLineLabels();
    }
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

  /** The x position of the datum at an index in `config.lines`. */
  private getX(i: number): number {
    return requirePosition(this.scales.x, this.config.x.values[i], 'Lines');
  }

  /** The y position of the datum at an index in `config.lines`. */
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
      .data<LinesGroupSelectionDatum>(
        this.config.lines,
        ([category]) => category
      )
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
    const [firstDatum] = getDataFromCategory(this.config, category);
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

  updateMarkerElements(): void {
    const markers = select(this.elRef.nativeElement).selectAll<
      SVGCircleElement,
      LinesMarkerDatum
    >(`.${this.class.marker}`);
    this.markers.next(markers);
  }

  getTooltipData(
    datumIndex: number
  ): Omit<
    LinesInteractionOutput<Datum>,
    'type' | 'fromAnchor' | 'customPosition' | 'defaultPosition'
  > {
    const datum = this.config.spec.data[datumIndex];
    const category = this.config.color.values[datumIndex];
    return {
      datum,
      color: this.scales.color(category),
      values: {
        strokeColor: category,
        x: formatPositionValue(this.config.spec.x, datum, datumIndex),
        y: formatPositionValue(this.config.spec.y, datum, datumIndex),
      },
      // Not `requirePosition`, because a custom action can ask for a datum that is not drawn. Its position is NaN.
      anchor: {
        x: this.scales.x(this.config.x.values[datumIndex]) ?? NaN,
        y: this.scales.y(this.config.y.values[datumIndex]) ?? NaN,
      },
      origin: requireLayoutValue(this.layout.svgElement(), 'SVG element'),
    };
  }
}
