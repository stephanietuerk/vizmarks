import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  InjectionToken,
  input,
  OutputRef,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { select } from 'd3';
import { Selection } from 'd3-selection';
import { BehaviorSubject, filter } from 'rxjs';
import { XyChartScales } from '../charts/xy-chart/xy-chart-scales.service';
import { requirePosition } from '../core/types/scale';
import { DataValue, NumberValue } from '../core/types/values';
import {
  formatPositionValue,
  scaleFitsPosition,
} from '../data-dimensions/chart-position';
import { getVisualValue } from '../data-dimensions/visual-value';
import { connectInteractiveMark } from '../interaction/connect-interactive-mark';
import { ExternalActionFor } from '../interaction/external-action';
import { InteractionAction } from '../interaction/interaction-action';
import { InteractiveMark } from '../interaction/interactive-mark';
import { ChartPoint } from '../interaction/mark-interaction';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { XyMarkScales } from '../marks/xy-marks/xy-marks';
import { VicXyPrimaryMarks } from '../marks/xy-marks/xy-primary-marks/xy-primary-marks';
import { DotsConfig } from './config/dots-config';
import { DotsInteraction, getDotsInteractionDatum } from './dots-interaction';

/** The fill of a dot whose fill scale returns no color for its value. */
const NO_VALUE_FILL = 'gray';

export const DOTS = new InjectionToken<DotsComponent<unknown>>('DotsComponent');

export type DotGroupSelection = Selection<
  SVGGElement,
  DotDatum,
  SVGGElement,
  unknown
>;
export type DotSelection = Selection<
  SVGCircleElement,
  DotDatum,
  SVGGElement,
  DotDatum
>;
export type DotLabelSelection = Selection<
  SVGTextElement,
  DotDatum,
  SVGGElement,
  DotDatum
>;

export type DotDatum = {
  index: number;
  x: DataValue | null | undefined;
  y: DataValue | null | undefined;
  fill: string | NumberValue;
  radius: string | NumberValue;
};

export interface DotsTooltipDatum<Datum> {
  datum: Datum;
  values: {
    x: string;
    y: string;
    fill: string | NumberValue;
    radius: string | NumberValue;
  };
  color: string;
}

type DotsSvgElement = 'g' | 'dot';

interface DotsScales<Datum> extends XyMarkScales<
  DataValue | null | undefined,
  DataValue | null | undefined
> {
  fill: DotsConfig<Datum>['fill']['scale'];
  radius: DotsConfig<Datum>['radius']['scale'];
}

@Component({
  selector: '[vic-primary-marks-dots]',
  template: '',
  styleUrl: './dots.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: VIC_PRIMARY_MARKS, useExisting: DotsComponent },
    { provide: DOTS, useExisting: DotsComponent },
  ],
  host: {
    '[class]': 'config.spec.marksClass',
  },
})
export class DotsComponent<
  Datum,
  // The type of `external`. `any` lets an action name the component without it.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  TExternal = any,
>
  extends VicXyPrimaryMarks<Datum, DotsConfig<Datum>, DotsScales<Datum>>
  implements InteractiveMark<DotsInteraction<Datum>>
{
  /** What happens to the dots while one of them is hovered or pinned. */
  readonly actions = input<
    readonly InteractionAction<DotsInteraction<Datum>, NoInfer<this>>[]
  >([]);
  /**
   * A piece of state from outside the chart that changes how the dots look, for example, which
   *  legend entry is hovered. `externalActions` say what it does. Null or undefined does nothing.
   */
  readonly external = input<TExternal | null | undefined>();
  /** What happens to the dots while `external` has a value. */
  readonly externalActions = input<
    readonly ExternalActionFor<TExternal, this>[]
  >([]);
  private readonly interactions = connectInteractiveMark<
    DotsInteraction<Datum>,
    this,
    TExternal
  >(this, {
    actions: this.actions,
    external: this.external,
    externalActions: this.externalActions,
  });
  /**
   * Emits the interaction of the dot that the pointer is on, or null when it is on none of
   *  these dots. Emits again for the same dot if the dots are drawn while it is hovered.
   */
  readonly hoveredChange: OutputRef<DotsInteraction<Datum> | null> =
    outputFromObservable(this.interactions.hoveredChange$);
  /**
   * Emits the interaction of the dot that is pinned, or null when none of these dots is.
   *  Emits again for the same dot if the dots are drawn while it is pinned.
   */
  readonly pinnedChange: OutputRef<DotsInteraction<Datum> | null> =
    outputFromObservable(this.interactions.pinnedChange$);
  dotGroups: DotGroupSelection;
  /** Null until the dots are first drawn. */
  dots = new BehaviorSubject<DotSelection | null>(null);
  dots$ = this.dots.asObservable().pipe(filter((s) => s !== null));
  /** The config and scales of the last draw, which the dots in the DOM were made from. */
  private drawnFrom: Pick<this, 'config' | 'scales'> | undefined;
  private elRef = inject<ElementRef<SVGGElement>>(ElementRef);

  get class(): Record<DotsSvgElement, string> {
    return {
      g: this.config.spec.marksClass + '-group',
      dot: this.config.spec.marksClass + '-dot',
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

  protected getMarkScales(scales: XyChartScales): DotsScales<Datum> {
    return {
      ...scales,
      fill: this.config.fill.scale,
      radius: this.config.radius.scale,
    };
  }

  /** Whether the chart's scales could have been made from this config. */
  protected scalesFitConfig(): boolean {
    return (
      scaleFitsPosition(this.scales.x, this.config.x) &&
      scaleFitsPosition(this.scales.y, this.config.y)
    );
  }

  drawMarks(): void {
    const transitionDuration = this.getTransitionDuration();
    this.drawDots(transitionDuration);
    this.updateDotElements();
    this.drawnFrom = { config: this.config, scales: this.scales };
    this.interactions.markDrawn();
  }

  drawDots(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      .duration(transitionDuration);

    this.dotGroups = select(this.elRef.nativeElement)
      .selectAll<SVGGElement, DotDatum>(`.${this.class.g}`)
      .data<DotDatum>(
        this.config.valueIndices.map((i) => this.getDotDatumFromIndex(i))
      )
      .join(
        (enter) =>
          enter
            .append('g')
            .attr('class', (d) =>
              `${this.class.g} ${this.config.spec.datumClass(this.config.spec.data[d.index], d.index)}`.trim()
            )
            .style('mix-blend-mode', this.config.spec.mixBlendMode)
            .attr('transform', (d) => this.getDotTransform(d)),
        (update) =>
          update
            .style('mix-blend-mode', this.config.spec.mixBlendMode)
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .attr('transform', (d) => this.getDotTransform(d)),
        (exit) => exit.remove()
      );

    this.dotGroups
      .selectAll<SVGCircleElement, DotDatum>(`.${this.class.dot}`)
      .data<DotDatum>((d) => [d])
      .join(
        (enter) =>
          enter
            .append('circle')
            .attr('class', this.class.dot)
            .attr('r', (d) => this.getDotRadius(d))
            .attr('fill', (d) => this.getDotFill(d))
            .attr('fill-opacity', this.config.spec.opacity)
            .attr(
              'stroke',
              this.config.spec.stroke
                ? (this.config.spec.stroke.color ?? null)
                : 'none'
            )
            .attr(
              'stroke-dasharray',
              this.config.spec.stroke?.dasharray ?? null
            )
            .attr('stroke-linecap', this.config.spec.stroke?.linecap ?? null)
            .attr('stroke-linejoin', this.config.spec.stroke?.linejoin ?? null)
            .attr('stroke-opacity', this.config.spec.stroke?.opacity ?? null)
            .attr('stroke-width', this.config.spec.stroke?.width ?? null),
        (update) =>
          update
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .attr('r', (d) => this.getDotRadius(d))
            .attr('fill', (d) => this.getDotFill(d))
            .attr(
              'stroke',
              this.config.spec.stroke
                ? (this.config.spec.stroke.color ?? null)
                : 'none'
            )
            .attr(
              'stroke-dasharray',
              this.config.spec.stroke?.dasharray ?? null
            )
            .attr('stroke-linecap', this.config.spec.stroke?.linecap ?? null)
            .attr('stroke-linejoin', this.config.spec.stroke?.linejoin ?? null)
            .attr('stroke-opacity', this.config.spec.stroke?.opacity ?? null)
            .attr('stroke-width', this.config.spec.stroke?.width ?? null),
        (exit) => exit.remove()
      );
  }

  getDotDatumFromIndex(index: number): DotDatum {
    return {
      index,
      x: this.config.x.values[index],
      y: this.config.y.values[index],
      fill: this.config.fill.values[index],
      radius: this.config.radius.values[index],
    };
  }

  getDotTransform(d: DotDatum): string {
    const x = requirePosition(this.scales.x, d.x, 'Dots');
    const y = requirePosition(this.scales.y, d.y, 'Dots');
    return `translate(${x}, ${y})`;
  }

  getDotFill(d: DotDatum): string {
    return getVisualValue(this.config.fill, d.index) ?? NO_VALUE_FILL;
  }

  getDotRadius(d: DotDatum): number {
    return getVisualValue(this.config.radius, d.index) ?? 0;
  }

  /** Returns the interaction for the dot that is the target element. */
  interactionAt(
    _pointer: ChartPoint,
    target: Element | null
  ): DotsInteraction<Datum> | null {
    if (
      !target ||
      !this.isDrawn() ||
      !this.elRef.nativeElement.contains(target) ||
      !target.matches(`.${this.class.dot}`)
    ) {
      return null;
    }
    return this.interactionFor(this.getRowIndex(target));
  }

  interactionFor(index: number): DotsInteraction<Datum> | null {
    if (!this.isDrawn()) return null;
    const element = select<SVGGElement, unknown>(this.elRef.nativeElement)
      .selectAll<SVGCircleElement, unknown>(`.${this.class.dot}`)
      .nodes()
      .find((dot) => this.getRowIndex(dot) === index);
    if (!element) return null;
    const dot = this.getDotDatumFromIndex(index);
    const x = requirePosition(this.scales.x, dot.x, 'Dots');
    const y = requirePosition(this.scales.y, dot.y, 'Dots');
    const radius = this.getDotRadius(dot);
    const datum = getDotsInteractionDatum(
      this.config,
      index,
      this.getDotFill(dot)
    );
    return {
      ...datum,
      anchor: { x, y },
      bounds: {
        height: radius * 2,
        width: radius * 2,
        x: x - radius,
        y: y - radius,
      },
      config: this.config,
      element,
      group: [datum],
    };
  }

  /**
   * Whether the dots in the DOM were drawn from the current config and scales. They are not
   *  before the first draw, or if the chart's scales do not fit the config.
   */
  private isDrawn(): boolean {
    return (
      this.drawnFrom !== undefined &&
      this.drawnFrom.config === this.config &&
      this.drawnFrom.scales === this.scales
    );
  }

  /**
   * Returns the index of the row that a dot is drawn from. It is read from the group around the
   *  dot, because a `select` from the groups, for example in an action, can replace what is
   *  bound to the dot.
   */
  private getRowIndex(dot: Element): number {
    return select<Element | null, DotDatum>(dot.parentElement).datum().index;
  }

  updateDotElements(): void {
    const dots = select(this.elRef.nativeElement).selectAll<
      SVGCircleElement,
      DotDatum
    >(`.${this.class.dot}`);
    this.dots.next(dots);
  }

  getTooltipData(dotDatum: DotDatum): DotsTooltipDatum<Datum> {
    const { index } = dotDatum;
    const { spec } = this.config;
    const datum = spec.data[index];
    return {
      datum,
      values: {
        fill: this.config.fill.values[index],
        radius: this.config.radius.values[index],
        x: formatPositionValue(spec.x, datum, index),
        y: formatPositionValue(spec.y, datum, index),
      },
      color: this.getDotFill(dotDatum),
    };
  }
}
