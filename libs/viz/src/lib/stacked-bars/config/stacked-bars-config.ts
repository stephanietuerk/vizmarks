import { BarsConfig, StackedBarsLayout } from '../../bars/config/bars-config';
import { DataValue } from '../../core/types/values';

export type StackedBarsConfig<
  Datum,
  TCategoricalValue extends DataValue,
> = BarsConfig<Datum, TCategoricalValue, StackedBarsLayout<TCategoricalValue>>;
