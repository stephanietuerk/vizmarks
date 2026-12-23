import { AxisTimeInterval } from 'd3';
import { TickFormat } from './format-tick';
import { TickWrap } from './tick-wrap/tick-wrap';

export interface Ticks<Tick> {
  readonly class: (d: Tick) => string;
  readonly fontSize: number | undefined;
  readonly format: TickFormat<Tick> | undefined;
  readonly labelsDisplay: boolean;
  readonly labelsStroke: string;
  readonly labelsStrokeOpacity: number;
  readonly labelsStrokeWidth: number;
  readonly marksDisplay: boolean;
  readonly rotate: number | undefined;
  readonly size: number | undefined;
  readonly sizeInner: number | undefined;
  readonly sizeOuter: number | undefined;
  readonly wrap: TickWrap | undefined;
}

export interface QuantitativeTicks<
  Tick extends number = number,
> extends Ticks<Tick> {
  readonly count: number | undefined;
  readonly spacing: number;
  readonly values: readonly Tick[] | undefined;
}

export interface DateTicks extends Ticks<Date> {
  readonly count: number | AxisTimeInterval | undefined;
  readonly spacing: number;
  readonly values: readonly Date[] | undefined;
}
