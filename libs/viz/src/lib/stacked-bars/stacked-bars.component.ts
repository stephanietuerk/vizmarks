import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  Input,
  ViewEncapsulation,
} from '@angular/core';
import { BaseType, Transition, select } from 'd3';
import { Selection } from 'd3-selection';
import { BarsComponent } from '../bars/bars.component';
import { getBandwidth, requirePosition } from '../core/types/scale';
import { DataValue } from '../core/types/values';
import { ChartRect } from '../interaction/mark-interaction';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { StackDatum } from './config/stack-datum';
import { StackedBarsConfig } from './config/stacked-bars-config';

export type StackedBarGroupSelection<
  TOrdinalValue extends DataValue = DataValue,
> = Selection<
  BaseType | SVGRectElement,
  StackDatum<TOrdinalValue>,
  SVGGElement | BaseType,
  readonly StackDatum<TOrdinalValue>[]
>;

// Ideally we would be able to use generic T with the component, but Angular doesn't yet support this, so we use "unknown"
// https://github.com/angular/angular/issues/46815, https://github.com/angular/angular/pull/47461
export const STACKED_BARS = new InjectionToken<
  StackedBarsComponent<unknown, DataValue>
>('StackedBarsComponent');

@Component({
  selector: '[vic-primary-marks-stacked-bars]',
  template: '',
  styleUrls: ['./stacked-bars.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: VIC_PRIMARY_MARKS, useExisting: StackedBarsComponent },
    { provide: STACKED_BARS, useExisting: StackedBarsComponent },
  ],
  host: {
    '[class]': 'config.spec.marksClass',
    '[style.mixBlendMode]': 'config.spec.mixBlendMode',
  },
})
export class StackedBarsComponent<
  Datum,
  TOrdinalValue extends DataValue,
  // The type of `external`. `any` lets an action name the component without it.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  TExternal = any,
> extends BarsComponent<Datum, TOrdinalValue, TExternal> {
  @Input() override config: StackedBarsConfig<Datum, TOrdinalValue>;
  stackedBarGroups: StackedBarGroupSelection<TOrdinalValue>;

  override drawBars(transitionDuration: number): void {
    const t = select(this.layout.svgElement())
      .transition()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .duration(transitionDuration) as Transition<SVGSVGElement, any, any, any>;

    this.stackedBarGroups = select(this.elRef.nativeElement)
      .selectAll<SVGGElement, readonly StackDatum<TOrdinalValue>[]>(
        `.${this.config.spec.marksClass}-category-group`
      )
      .data<readonly StackDatum<TOrdinalValue>[]>(this.config.layout.series)
      .join('g')
      .attr('class', `${this.config.spec.marksClass}-category-group`.trim())
      .attr('fill', (_, i) =>
        this.config.color.scale(this.config.color.domain[i])
      )
      .selectAll(`.${this.class.g}`)
      .data((d) => d)
      .join((enter) =>
        enter
          .append('g')
          .attr('class', (d) =>
            `${this.class.g} ${d.i === undefined ? '' : this.config.spec.datumClass(this.config.spec.data[d.i], d.i)}`.trim()
          )
      );

    this.stackedBarGroups
      .selectAll(`.${this.class.bar}`)
      .data((d) => [d])
      .join(
        (enter) =>
          enter
            .append('rect')
            .attr('class', () => this.class.bar)
            .attr('x', (d) => this.getStackElementX(d))
            .attr('y', (d) => this.getStackElementY(d))
            .attr('width', (d) => this.getStackElementWidth(d))
            .attr('height', (d) => this.getStackElementHeight(d))
            .attr('fill', (d) => this.getStackElementFill(d)),
        (update) =>
          update.call((update) =>
            update
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .transition(t as any)
              .attr('x', (d) => this.getStackElementX(d))
              .attr('y', (d) => this.getStackElementY(d))
              .attr('width', (d) => this.getStackElementWidth(d))
              .attr('height', (d) => this.getStackElementHeight(d))
              .attr('fill', (d) => this.getStackElementFill(d))
          ),
        (exit) =>
          exit // fancy exit needs to be tested with actual/any data
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .transition(t as any)
            .delay((_, i) => i * 20)
            .attr('y', this.scales.y(0) ?? null)
            .attr('height', 0)
            .remove()
      );
  }

  getStackElementX(datum: StackDatum<TOrdinalValue>): number {
    if (this.config.dimensions.ordinal === 'x') {
      return requirePosition(this.ordinalScale, datum.ordinal, 'Stacked Bars');
    } else {
      return Math.min(
        this.getStackPosition(datum[0]),
        this.getStackPosition(datum[1])
      );
    }
  }

  getStackElementY(datum: StackDatum<TOrdinalValue>): number {
    if (this.config.dimensions.ordinal === 'x') {
      return Math.min(
        this.getStackPosition(datum[0]),
        this.getStackPosition(datum[1])
      );
    } else {
      return requirePosition(this.ordinalScale, datum.ordinal, 'Stacked Bars');
    }
  }

  getStackElementWidth(datum: StackDatum<TOrdinalValue>): number {
    if (this.config.dimensions.ordinal === 'x') {
      return getBandwidth(this.scales.x);
    } else {
      return Math.abs(
        this.getStackPosition(datum[0]) - this.getStackPosition(datum[1])
      );
    }
  }

  getStackElementHeight(datum: StackDatum<TOrdinalValue>): number {
    if (this.config.dimensions.ordinal === 'x') {
      return Math.abs(
        this.getStackPosition(datum[0]) - this.getStackPosition(datum[1])
      );
    } else {
      return getBandwidth(this.scales.y);
    }
  }

  private getStackPosition(value: number): number {
    return requirePosition(this.quantitativeScale, value, 'Stacked Bars');
  }

  /** Returns null if the bar has no custom fill options, so that it inherits its category's color. */
  getStackElementFill(datum: StackDatum<TOrdinalValue>): string | null {
    if (!this.config.spec.customFills || datum.i === undefined) {
      return null;
    }
    return this.getBarPattern(this.getBarDatumFromIndex(datum.i));
  }

  /** Returns undefined for a segment that stands in for a missing row. */
  protected override getRowIndex(element: Element): number | undefined {
    return this.getGroupDatum<StackDatum<TOrdinalValue>>(element).i;
  }

  protected override getBarBounds(bar: SVGRectElement): ChartRect {
    const datum = this.getGroupDatum<StackDatum<TOrdinalValue>>(bar);
    return {
      height: this.getStackElementHeight(datum),
      width: this.getStackElementWidth(datum),
      x: this.getStackElementX(datum),
      y: this.getStackElementY(datum),
    };
  }

  /** Returns undefined for a segment that stands in for a missing row. */
  getSourceDatumFromStackedBarDatum(datum: StackDatum): Datum | undefined {
    return datum.i === undefined ? undefined : this.config.spec.data[datum.i];
  }
}
