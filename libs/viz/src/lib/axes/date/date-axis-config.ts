import { XyAxisConfig } from '../base/config/xy-axis-config';
import { AxisSide, XAxisSide, YAxisSide } from '../side/axis-side';
import { DateTicks } from '../ticks/ticks';

export interface VicDateAxisConfig<
  Side extends AxisSide = AxisSide,
> extends XyAxisConfig<Date, Side> {
  readonly kind: 'date';
  readonly ticks: DateTicks;
}

export type VicXDateAxisConfig = VicDateAxisConfig<XAxisSide>;

export type VicYDateAxisConfig = VicDateAxisConfig<YAxisSide>;
