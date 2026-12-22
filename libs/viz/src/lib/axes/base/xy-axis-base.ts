import {
  AfterRenderRef,
  afterNextRender,
  Directive,
  ElementRef,
  inject,
  Injector,
} from '@angular/core';
import { Axis, select, Selection, Transition } from 'd3';
import { getBandwidth, PositionScale } from '../../core';
import { ContinuousValue, DataValue } from '../../core/types/values';
import { XyAuxMarks } from '../../marks';
import { SvgTextWrap } from '../../svg-text-wrap/svg-text-wrap';
import { getAxisPlacement } from '../side/axis-side';
import { Ticks } from '../ticks/ticks';
import { XyAxisConfig } from './config/xy-axis-config';

type AxisSvgElements = 'gridGroup' | 'gridLine' | 'label' | 'axisGroup';

/** The `<g>` that an axis or its grid is drawn into, appended to the host element. */
type AxisGroupSelection = Selection<SVGGElement, unknown, null, undefined>;

/** Tick label elements, to which D3's axis binds the tick values. */
type TickTextSelection<Tick> = Selection<
  SVGTextElement,
  Tick,
  SVGGElement,
  unknown
>;

/** A D3 axis constructor, such as `axisBottom` or `axisLeft`. */
type AxisFunction<Tick extends DataValue> = (
  scale: PositionScale<Tick>
) => Axis<Tick>;

/**
 * A base directive for all axes.
 */
@Directive()
export abstract class XyAxis<
  Tick extends DataValue | ContinuousValue,
  TicksConfig extends Ticks<Tick>,
> extends XyAuxMarks<
  unknown,
  XyAxisConfig<Tick> & { readonly ticks: TicksConfig }
> {
  axis: Axis<Tick>;
  axisFunction: AxisFunction<Tick>;
  axisGroup: AxisGroupSelection;
  gridGroup: AxisGroupSelection;
  scale: PositionScale<Tick>;
  elRef = inject<ElementRef<SVGGElement>>(ElementRef);
  // used to ensure that a zero axis does not transition in position from baseline on first draw
  isFirstDraw = true;
  readonly injector = inject(Injector);
  /** Reports a scale of the wrong kind. Set from when one is received until a matching one is. */
  scaleMismatchReport: AfterRenderRef | undefined;

  abstract setAxisFunction(): void;
  abstract setTranslate(): void;
  abstract setTicks(tickFormat: string | ((value: Tick) => string)): void;
  abstract setScale(): void;
  abstract createLabel(): void;
  abstract getBaselineTranslate(): string | null;

  get class(): Record<AxisSvgElements, string> {
    return {
      gridGroup: 'vic-grid-group',
      gridLine: 'vic-grid-line',
      axisGroup: 'vic-axis-group',
      label: 'vic-axis-label',
    };
  }

  /**
   * Returns an error message if the kind of the axis does not match the kind of `scale`, or null
   *  if it does. The base axis accepts any scale; ordinal and quantitative axes override this.
   */
  getScaleMismatch(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    scale: PositionScale<Tick>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    dimension: 'x' | 'y'
  ): string | null {
    return null;
  }

  /**
   * Sets `scale`, unless its kind does not match the axis. In that case the axis does not draw,
   *  and throws after the next render if it still exists and has not received a matching scale.
   *
   * The wait is for charts whose marks swap their ordinal and quantitative dimensions. The marks
   *  can publish the new scales before Angular removes the axes that matched the old ones.
   */
  updateScale(scale: PositionScale<Tick>, dimension: 'x' | 'y'): void {
    const mismatch = this.getScaleMismatch(scale, dimension);
    if (mismatch === null) {
      this.scaleMismatchReport?.destroy();
      this.scaleMismatchReport = undefined;
      this.scale = scale;
    } else if (!this.scaleMismatchReport) {
      // Angular cancels the callback if the axis is destroyed first.
      this.scaleMismatchReport = afterNextRender(
        () => {
          throw new Error(mismatch);
        },
        { injector: this.injector }
      );
    }
  }

  override initFromConfig(): void {
    this.drawMarks();
  }

  setAxisFromScaleAndConfig(): void {
    this.axis = this.axisFunction(this.scale);

    this.setTickSize();
    if (this.config.ticks.format) {
      this.setTicks(this.config.ticks.format);
    }
  }

  setTickSize(): void {
    if (this.config.ticks.size !== undefined) {
      this.axis.tickSize(this.config.ticks.size);
    } else {
      if (this.config.ticks.sizeInner !== undefined) {
        this.axis.tickSizeInner(this.config.ticks.sizeInner);
      }
      if (this.config.ticks.sizeOuter !== undefined) {
        this.axis.tickSizeOuter(this.config.ticks.sizeOuter);
      }
    }
    const baselineTranslate = this.getBaselineTranslate();
    if (baselineTranslate) {
      this.axis.tickSizeOuter(0);
    }
  }

  drawMarks(): void {
    this.setScale();
    if (this.scaleMismatchReport) return;
    this.setAxisFunction();
    this.setTranslate();
    this.setAxisFromScaleAndConfig();
    this.drawAxis();
    this.isFirstDraw = false;
  }

  drawAxis(): void {
    if (!this.axisGroup) {
      this.axisGroup = select(this.elRef.nativeElement)
        .append('g')
        .attr('class', this.class.axisGroup);
    }

    // Remove domain to avoid odd baseline/zero-axis positioning during transitions
    this.axisGroup.select('.domain').remove();

    this.getTransition(this.axisGroup)
      .call(this.axis)
      .on('end', () => {
        this.processTicks();
        this.processDomain();
        this.drawGrid();
      });

    // Hide elements immediately based on config to prevent flash during transition
    this.hideElementsPerConfig();
    this.processTickLabels();
    if (this.config.label) {
      this.createLabel();
    }
  }

  hideElementsPerConfig(): void {
    // Remove tick marks immediately if configured to be hidden
    if (this.config.ticks.marksDisplay === false) {
      this.axisGroup.selectAll('.tick line').interrupt().remove();
    }

    // Remove tick labels immediately if configured to be hidden
    if (this.config.ticks.labelsDisplay === false) {
      this.axisGroup.selectAll('.tick text').interrupt().remove();
    }

    // Remove baseline immediately if not displayed and no zero baseline exists
    const zeroAxisTranslate = this.getBaselineTranslate();
    if (!this.config.baseline.display && zeroAxisTranslate === null) {
      this.axisGroup.select('.domain').interrupt().remove();
    }
  }

  processTicks(): void {
    const tickText = select(this.elRef.nativeElement).selectAll<
      SVGTextElement,
      Tick
    >('.tick text');
    if (this.config.ticks.class) {
      select(this.elRef.nativeElement)
        .selectAll<SVGGElement, Tick>('.tick')
        .each((d, i, nodes) => {
          const labelClass = this.config.ticks.class(d);
          if (labelClass) {
            select(nodes[i]).classed(labelClass, true);
          } else {
            ///remove any previous class
            select(nodes[i]).attr('class', 'tick');
          }
        });
    }
    if (this.config.ticks.fontSize) {
      this.setTickFontSize(tickText);
    }
    // TODO: Determine if this needs to be called from the on('end') of the axisGroup transition
    // or if if should be moved to processTickLabels. I think there is a reason it is here. (?)
    if (this.config.ticks.wrap && this.config.ticks.wrap.width !== undefined) {
      this.wrapAxisTickText(tickText);
    }
  }

  setTickFontSize(tickTextSelection: TickTextSelection<Tick>): void {
    tickTextSelection.attr('font-size', this.config.ticks.fontSize);
  }

  wrapAxisTickText(tickTextSelection: TickTextSelection<Tick>): void {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { width, ...properties } = this.config.ticks.wrap;

    let wrapWidth: number;
    if (this.config.ticks.wrap.width === 'bandwidth') {
      wrapWidth = getBandwidth(this.scale);
    } else if (typeof this.config.ticks.wrap.width === 'function') {
      const chartWidth = this.scale.range()[1] - this.scale.range()[0];
      const numOfTicks = select(this.elRef.nativeElement)
        .selectAll('.tick')
        .size();
      wrapWidth = this.config.ticks.wrap.width(chartWidth, numOfTicks);
    } else {
      wrapWidth = this.config.ticks.wrap.width;
    }
    const wrap = new SvgTextWrap({ ...properties, width: wrapWidth });
    wrap.wrap(tickTextSelection);
  }

  processDomain(): void {
    const zeroAxisTranslate = this.getBaselineTranslate();

    if (
      this.config.baseline.zeroBaseline.display &&
      zeroAxisTranslate !== null
    ) {
      this.axisGroup.call((g) =>
        g
          .select('.domain')
          .attr('transform', zeroAxisTranslate)
          .attr('class', 'domain baseline zero-axis-baseline')
          .attr('stroke-dasharray', this.config.baseline.zeroBaseline.dasharray)
      );
    }

    if (zeroAxisTranslate === null) {
      this.axisGroup.call((g) =>
        g
          .select('.domain')
          .attr('class', 'domain baseline')
          .attr('transform', null)
          .attr('stroke-dasharray', null)
      );
    }
  }

  processTickLabels(): void {
    if (this.config.ticks.rotate) {
      this.axisGroup.call((g) =>
        g
          .selectAll('.tick text')
          .style('transform', `rotate(${-this.config.ticks.rotate}deg)`)
          .attr('text-anchor', 'end')
          .attr('alignment-baseline', 'start')
      );
    }

    if (
      this.config.ticks.labelsStroke ||
      this.config.ticks.labelsStrokeOpacity ||
      this.config.ticks.labelsStrokeWidth
    ) {
      this.axisGroup.call((g) =>
        g
          .selectAll('.tick text')
          .attr('stroke', this.config.ticks.labelsStroke)
          .attr('stroke-opacity', this.config.ticks.labelsStrokeOpacity)
          .attr('stroke-width', this.config.ticks.labelsStrokeWidth)
      );
    }
  }

  otherAxisHasPosAndNegValues(dimension: 'x' | 'y'): boolean {
    const otherDimension = dimension === 'x' ? 'y' : 'x';
    const otherScale: PositionScale<DataValue> = this.scales[otherDimension];
    const domain = otherScale.domain();
    // An ordinal scale has no position for zero, and zero on a date scale is 1 January 1970.
    if (otherScale.bandwidth !== undefined || domain[0] instanceof Date) {
      return false;
    }
    const start = Number(domain[0]);
    const end = Number(domain[1]);
    if (domain.length > 2 || isNaN(start) || isNaN(end)) {
      return false;
    }
    return start < 0 && end > 0;
  }

  drawGrid(): void {
    if (this.config.grid) {
      if (!this.gridGroup) {
        this.gridGroup = select(this.elRef.nativeElement)
          .append('g')
          .attr('class', this.class.gridGroup);
      }

      this.getTransition(this.gridGroup)
        .call(this.axis.tickSizeInner(this.getGridLineLength()))
        .selectAll('.tick')
        .attr('class', `tick ${this.class.gridLine}`)
        .style('display', (_, i) =>
          this.config.grid.filter(i) ? null : 'none'
        )
        .select('line')
        .attr('stroke', this.config.grid.stroke.color)
        .attr('stroke-dasharray', this.config.grid.stroke.dasharray)
        .attr('stroke-width', this.config.grid.stroke.width)
        .attr('opacity', this.config.grid.stroke.opacity)
        .attr('stroke-linecap', this.config.grid.stroke.linecap)
        .attr('stroke-linejoin', this.config.grid.stroke.linejoin);

      this.gridGroup.call((g) => {
        g.selectAll('text').remove();
        g.selectAll('.domain').remove();
      });
    } else {
      select(this.elRef.nativeElement)
        .select(`.${this.class.gridGroup}`)
        .remove();

      this.gridGroup = undefined;
    }
  }

  getGridLineLength(): number {
    const gridLineScale: PositionScale<DataValue> =
      this.scales[getAxisPlacement(this.config.side).crossDimension];
    return -1 * Math.abs(gridLineScale.range()[1] - gridLineScale.range()[0]);
  }

  getTransition(
    selection: AxisGroupSelection
  ): Transition<SVGGElement, unknown, null, undefined> {
    const transitionDuration = this.isFirstDraw
      ? 0
      : this.getTransitionDuration();
    return selection.transition().duration(transitionDuration);
  }
}
