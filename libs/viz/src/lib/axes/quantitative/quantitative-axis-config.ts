import { ContinuousValue } from '../../core/types/values';
import { XyAxisConfig } from '../base/config/xy-axis-config';
import { AxisSide, XAxisSide, YAxisSide } from '../side/axis-side';
import { QuantitativeTicks } from '../ticks/ticks';

export interface VicQuantitativeAxisConfig<
  Tick extends ContinuousValue,
  Side extends AxisSide = AxisSide,
> extends XyAxisConfig<Tick, Side> {
  readonly kind: 'quantitative';
  readonly ticks: QuantitativeTicks<Tick>;
}

export type VicXQuantitativeAxisConfig<Tick extends ContinuousValue> =
  VicQuantitativeAxisConfig<Tick, XAxisSide>;

export type VicYQuantitativeAxisConfig<Tick extends ContinuousValue> =
  VicQuantitativeAxisConfig<Tick, YAxisSide>;
