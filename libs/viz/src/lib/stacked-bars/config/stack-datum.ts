import { InternMap, SeriesPoint } from 'd3';
import { DataValue } from '../../core/types/values';

/** What D3 stacks: a categorical value, and the index of its source row per category. */
export type StackRow<TCategoricalValue extends DataValue> = [
  TCategoricalValue,
  InternMap<string, number>,
];

/** One bar of a stack. */
export type StackDatum<TCategoricalValue extends DataValue = DataValue> =
  SeriesPoint<StackRow<TCategoricalValue>> & {
    /** The index of the source datum, or undefined if the category has no datum at `categorical`. */
    readonly i: number | undefined;
    readonly categorical: TCategoricalValue;
  };
