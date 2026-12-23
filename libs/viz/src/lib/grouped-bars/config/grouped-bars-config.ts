import { BarsConfig, GroupedBarsLayout } from '../../bars/config/bars-config';
import { DataValue } from '../../core/types/values';

export type GroupedBarsConfig<
  Datum,
  TCategoricalValue extends DataValue,
> = BarsConfig<Datum, TCategoricalValue, GroupedBarsLayout>;
