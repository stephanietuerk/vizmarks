import { safeAssign } from 'vizmarks-app-kit';
import { TickWrap } from './tick-wrap/tick-wrap';
import { QuantitativeTicksOptions, TicksOptions } from './ticks-options';

export class Ticks<Tick> implements TicksOptions<Tick> {
  class: (d: Tick) => string;
  fontSize: number;
  format: string | ((value: Tick) => string);
  labelsDisplay: boolean;
  labelsStroke: string;
  labelsStrokeOpacity: number;
  labelsStrokeWidth: number;
  marksDisplay: boolean;
  rotate: number;
  size: number;
  sizeInner: number;
  sizeOuter: number;
  wrap: TickWrap;

  constructor(options: TicksOptions<Tick>) {
    safeAssign(this, options);
  }
}

export class QuantitativeTicks<Tick> extends Ticks<Tick> {
  count: number;
  spacing: number;
  values: Tick[];

  constructor(options: QuantitativeTicksOptions<Tick>) {
    super(options);
  }
}
