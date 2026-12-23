import {
  AfterRenderRef,
  afterNextRender,
  Directive,
  ElementRef,
  inject,
  Injector,
} from '@angular/core';
import { Axis, select, Selection, Transition } from 'd3';
import { getBandwidth, PositionScale } from '../../core/types/scale';
import { DataValue } from '../../core/types/values';
import { XyChartScales } from '../../charts/xy-chart/xy-chart-scales.service';
import { XyAuxMarks } from '../../marks/xy-marks/xy-aux-marks/xy-aux-marks';
import { SvgTextWrap } from '../../svg-text-wrap/svg-text-wrap';
import { AXIS_CLASS } from '../axis-classes';
import { Grid } from '../grid/grid-config';
import { drawAxisLabel } from '../label/draw-axis-label';
import {
  getAxisPlacement,
  getAxisTranslate,
  getZeroBaselineTranslate,
} from '../side/axis-side';
import { TickFormat } from '../ticks/format-tick';
import { TickWrap } from '../ticks/tick-wrap/tick-wrap';
import { XyAxisConfig } from './config/xy-axis-config';
import { getScaleMismatch } from './scale-mismatch';

/** The `<g>` that an axis or its grid is drawn into, appended to the host element. */
type AxisGroupSelection = Selection<SVGGElement, unknown, null, undefined>;

/** What the latest draw made from the config and the chart's scales. */
interface AxisDraw<Tick> {
  readonly scale: PositionScale<Tick>;
  readonly axis: Axis<Tick>;
  /** Moves the axis line to zero on the other axis. Null if it stays at the side of the chart. */
  readonly zeroBaselineTranslate: string | null;
}

/**
 * A base directive for all axes.
 */
@Directive({
  host: {
    '[class]': 'config.marksClass',
    class: 'vic-axis',
    '[style.mix-blend-mode]': 'config.mixBlendMode',
    '[attr.transform]': 'translate',
  },
})
export abstract class XyAxis<
  Tick extends DataValue,
  TConfig extends XyAxisConfig<Tick>,
> extends XyAuxMarks<unknown, TConfig> {
  /** Puts the axis at its side of the chart. Null until the first draw. */
  protected translate: string | null = null;

  private readonly elRef = inject<ElementRef<SVGGElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private axisGroup: AxisGroupSelection | undefined;
  private gridGroup: AxisGroupSelection | undefined;
  private latestDraw: AxisDraw<Tick> | undefined;
  /** Reports a scale of the wrong kind. Set from when one is received until a matching one is. */
  private scaleMismatchReport: AfterRenderRef | undefined;

  /** Sets which ticks D3 draws, and their labels. The format is undefined if the config has none. */
  protected abstract setTicks(
    axis: Axis<Tick>,
    format: TickFormat<Tick> | undefined,
    scale: PositionScale<Tick>
  ): void;

  drawMarks(): void {
    const scale = this.getMatchingScale();
    if (scale === null) return;

    const { side } = this.config;
    this.translate = getAxisTranslate(side, this.scales);
    const zeroBaselineTranslate = getZeroBaselineTranslate(side, this.scales);
    const axis = this.createAxis(scale, zeroBaselineTranslate !== null);

    // used to ensure that a zero axis does not transition in position from baseline on first draw
    const isFirstDraw = this.latestDraw === undefined;
    this.latestDraw = { scale, axis, zeroBaselineTranslate };
    this.drawAxis(this.latestDraw, isFirstDraw);
  }

  /**
   * Returns the axis's scale, or null if the kind that the marks published for it does not match
   *  the axis, or if they published no kinds. In that case the axis
   *  does not draw, and throws after the next render if it still exists and has not received a
   *  matching scale.
   *
   * The wait is for charts whose marks swap their ordinal and quantitative dimensions. The marks
   *  can publish the new scales before Angular removes the axes that matched the old ones.
   */
  private getMatchingScale(): PositionScale<Tick> | null {
    const { dimension } = getAxisPlacement(this.config.side);
    const scale: PositionScale<Tick> = this.scales[dimension];
    // Undefined if a primary marks component set the scales without kinds, which the type does not prevent.
    const kinds: XyChartScales['kinds'] | undefined = this.scales.kinds;
    const mismatch = getScaleMismatch(
      this.config.kind,
      dimension,
      kinds?.[dimension]
    );
    if (mismatch === null) {
      this.scaleMismatchReport?.destroy();
      this.scaleMismatchReport = undefined;
      return scale;
    }
    // Angular cancels the callback if the axis is destroyed first.
    this.scaleMismatchReport ??= afterNextRender(
      () => {
        throw new Error(mismatch);
      },
      { injector: this.injector }
    );
    return null;
  }

  private createAxis(
    scale: PositionScale<Tick>,
    hasZeroBaseline: boolean
  ): Axis<Tick> {
    const { side, ticks } = this.config;
    const axis = getAxisPlacement(side).createAxis(scale);
    if (ticks.size !== undefined) {
      axis.tickSize(ticks.size);
    } else {
      if (ticks.sizeInner !== undefined) axis.tickSizeInner(ticks.sizeInner);
      if (ticks.sizeOuter !== undefined) axis.tickSizeOuter(ticks.sizeOuter);
    }
    if (hasZeroBaseline) axis.tickSizeOuter(0);
    this.setTicks(axis, ticks.format, scale);
    return axis;
  }

  private drawAxis(draw: AxisDraw<Tick>, isFirstDraw: boolean): void {
    const group = (this.axisGroup ??= this.appendGroup(AXIS_CLASS.axisGroup));

    // Remove domain to avoid odd baseline/zero-axis positioning during transitions
    group.select('.domain').remove();

    this.getTransition(group, isFirstDraw ? 0 : this.getTransitionDuration())
      .call(draw.axis)
      .on('end', () => this.finishLatestDraw(group));

    // Hide elements immediately based on config to prevent flash during transition
    this.hideElementsPerConfig(group, draw);
    this.processTickLabels(group);
    const { label, side } = this.config;
    const margin = this.layout.margin();
    if (label && margin) {
      drawAxisLabel({ group, label, side, scale: draw.scale, margin });
    }
  }

  /**
   * Draws what depends on the final positions of D3's ticks. Reads the latest draw and not the one
   *  that made the transition, because a chart whose size and data change together draws twice, and
   *  the first transition can end before the second one starts. Its grid should go to the new data.
   */
  private finishLatestDraw(group: AxisGroupSelection): void {
    if (!this.latestDraw) return;
    this.processTicks(this.latestDraw.scale);
    this.processDomain(group, this.latestDraw.zeroBaselineTranslate);
    this.drawGrid(this.latestDraw.axis);
  }

  private hideElementsPerConfig(
    group: AxisGroupSelection,
    { zeroBaselineTranslate }: AxisDraw<Tick>
  ): void {
    const { baseline, ticks } = this.config;
    if (ticks.marksDisplay === false) {
      group.selectAll('.tick line').interrupt().remove();
    }
    if (ticks.labelsDisplay === false) {
      group.selectAll('.tick text').interrupt().remove();
    }
    if (!baseline.display && zeroBaselineTranslate === null) {
      group.select('.domain').interrupt().remove();
    }
  }

  private processTicks(scale: PositionScale<Tick>): void {
    const { ticks } = this.config;
    const host = select(this.elRef.nativeElement);
    host.selectAll<SVGGElement, Tick>('.tick').each((d, i, nodes) => {
      const tickClass = ticks.class(d);
      if (tickClass) {
        select(nodes[i]).classed(tickClass, true);
      } else {
        select(nodes[i]).attr('class', 'tick');
      }
    });
    const tickText = host.selectAll<SVGTextElement, Tick>('.tick text');
    if (ticks.fontSize) tickText.attr('font-size', ticks.fontSize);
    if (ticks.wrap?.width !== undefined) {
      new SvgTextWrap({
        ...ticks.wrap,
        width: this.getWrapWidth(ticks.wrap.width, scale),
      }).wrap(tickText);
    }
  }

  private getWrapWidth(
    width: NonNullable<TickWrap['width']>,
    scale: PositionScale<Tick>
  ): number {
    if (width === 'bandwidth') return getBandwidth(scale);
    if (typeof width === 'number') return width;
    const [start, end] = scale.range();
    const numOfTicks = select(this.elRef.nativeElement)
      .selectAll('.tick')
      .size();
    return width(end - start, numOfTicks);
  }

  private processDomain(
    group: AxisGroupSelection,
    zeroBaselineTranslate: string | null
  ): void {
    const { zeroBaseline } = this.config.baseline;
    if (zeroBaselineTranslate === null) {
      group
        .select('.domain')
        .attr('class', 'domain baseline')
        .attr('transform', null)
        .attr('stroke-dasharray', null);
    } else if (zeroBaseline.display) {
      group
        .select('.domain')
        .attr('transform', zeroBaselineTranslate)
        .attr('class', 'domain baseline zero-axis-baseline')
        .attr('stroke-dasharray', zeroBaseline.dasharray);
    }
  }

  private processTickLabels(group: AxisGroupSelection): void {
    const { ticks } = this.config;
    const labels = group.selectAll('.tick text');
    if (ticks.rotate) {
      labels
        .style('transform', `rotate(${-ticks.rotate}deg)`)
        .attr('text-anchor', 'end')
        .attr('alignment-baseline', 'start');
    }
    labels
      .attr('stroke', ticks.labelsStroke)
      .attr('stroke-opacity', ticks.labelsStrokeOpacity)
      .attr('stroke-width', ticks.labelsStrokeWidth);
  }

  private drawGrid(axis: Axis<Tick>): void {
    const { grid } = this.config;
    if (!grid) {
      this.gridGroup?.remove();
      this.gridGroup = undefined;
      return;
    }
    const group = (this.gridGroup ??= this.appendGroup(AXIS_CLASS.gridGroup));
    this.drawGridLines(group, axis, grid);
    group.selectAll('text').remove();
    group.selectAll('.domain').remove();
  }

  private drawGridLines(
    group: AxisGroupSelection,
    axis: Axis<Tick>,
    { filter, stroke }: Grid
  ): void {
    this.getTransition(group, this.getTransitionDuration())
      .call(axis.tickSizeInner(this.getGridLineLength()))
      .selectAll('.tick')
      .attr('class', `tick ${AXIS_CLASS.gridLine}`)
      .style('display', (_, i) => (filter(i) ? null : 'none'))
      .select('line')
      .attr('stroke', stroke.color ?? null)
      .attr('stroke-dasharray', stroke.dasharray)
      .attr('stroke-width', stroke.width)
      .attr('opacity', stroke.opacity)
      .attr('stroke-linecap', stroke.linecap)
      .attr('stroke-linejoin', stroke.linejoin);
  }

  private getGridLineLength(): number {
    const { crossDimension } = getAxisPlacement(this.config.side);
    const [start, end] = this.scales[crossDimension].range();
    return -1 * Math.abs(end - start);
  }

  private appendGroup(className: string): AxisGroupSelection {
    return select(this.elRef.nativeElement)
      .append('g')
      .attr('class', className);
  }

  private getTransition(
    group: AxisGroupSelection,
    duration: number
  ): Transition<SVGGElement, unknown, null, undefined> {
    return group.transition().duration(duration);
  }
}
