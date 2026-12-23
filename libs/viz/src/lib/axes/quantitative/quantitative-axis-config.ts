import { XyAxisConfig } from '../base/config/xy-axis-config';
import { AxisSide, XAxisSide, YAxisSide } from '../side/axis-side';
import { QuantitativeTicks } from '../ticks/ticks';

export interface VicQuantitativeAxisConfig<
  Tick extends number = number,
  Side extends AxisSide = AxisSide,
> extends XyAxisConfig<Tick, Side> {
  readonly kind: 'quantitative';
  readonly ticks: QuantitativeTicks<Tick>;
}

export type VicXQuantitativeAxisConfig<Tick extends number = number> =
  VicQuantitativeAxisConfig<Tick, XAxisSide>;

export type VicYQuantitativeAxisConfig<Tick extends number = number> =
  VicQuantitativeAxisConfig<Tick, YAxisSide>;
