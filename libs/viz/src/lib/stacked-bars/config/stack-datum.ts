import { InternMap, SeriesPoint } from 'd3';
import { DataValue } from '../../core/types/values';

/** What D3 stacks: an ordinal value, and the index of its source row per category. */
export type StackRow<TOrdinalValue extends DataValue> = [
  TOrdinalValue,
  InternMap<string, number>,
];

/** One bar of a stack. */
export type StackDatum<TOrdinalValue extends DataValue = DataValue> =
  SeriesPoint<StackRow<TOrdinalValue>> & {
    /** The index of the source datum, or undefined if the category has no datum at `ordinal`. */
    readonly i: number | undefined;
    readonly ordinal: TOrdinalValue;
  };
