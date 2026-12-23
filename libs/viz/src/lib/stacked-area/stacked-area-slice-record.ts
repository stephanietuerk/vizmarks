import { ContinuousValue, DataValue, NumberValue } from '../core/types/values';
import { formatPositionValue } from '../data-dimensions/chart-position';
import { MarkRecord } from '../interaction/mark-record';
import { MarkDescription } from '../interaction/mark-record-parts';
import {
  StackedAreaConfig,
  StackedAreaPoint,
} from './config/stacked-area-config';

/**
 * The values of the dimensions of a stacked area. `color` is the category of the area. `x` is
 *  never missing, because a datum without it has no slice. `y` can be, because the slice of a datum
 *  without it has no height.
 */
export interface StackedAreaSliceValues<TCategoricalValue extends DataValue> {
  readonly color: TCategoricalValue;
  readonly x: ContinuousValue;
  readonly y: NumberValue;
}

/**
 * Describes one slice of an area, which is the mark that represents a datum: the area of a category
 *  at an x value. An area is a series of these marks.
 *
 * `bounds` is a rectangle with no width, from the top of the area to its bottom at the x value.
 *  `anchor` is the top of the slice. `element` is the area, which all of its slices share. `group`
 *  holds the records of the slices of every category at the x value.
 */
export type StackedAreaSliceRecord<
  Datum,
  TCategoricalValue extends DataValue,
> = MarkRecord<Datum, StackedAreaSliceValues<TCategoricalValue>>;

/** A point of an area that is drawn from a row of the data. */
export interface StackedAreaRowPoint<TCategoricalValue extends DataValue> {
  /** The index of the row. */
  readonly index: number;
  readonly point: StackedAreaPoint<TCategoricalValue>;
  /** The index of the area in the series of the config. */
  readonly seriesIndex: number;
}

/** Describes the slice for the datum at an index of a config's data. Throws if it has no slice. */
export function getStackedAreaSliceDescription<
  Datum,
  TCategoricalValue extends DataValue,
>(
  config: StackedAreaConfig<Datum, TCategoricalValue>,
  index: number
): MarkDescription<StackedAreaSliceRecord<Datum, TCategoricalValue>> {
  const { spec } = config;
  const datum = spec.data[index];
  const category = config.color.values[index];
  const x = config.x.values[index];
  if (x === null || x === undefined) {
    throw new Error(
      `Stacked Area: the datum at index ${index} has no slice, because it has no x value.`
    );
  }
  return {
    color: config.color.scale(category),
    datum,
    formatted: {
      color: spec.color.formatFunction?.(datum) ?? String(category),
      x: formatPositionValue(spec.x, datum, index),
      y: formatPositionValue(spec.y, datum, index),
    },
    index,
    values: { color: category, x, y: config.y.values[index] },
  };
}

/**
 * Returns the points that are drawn from rows of the data, in drawn order: by area, then from
 *  left to right. If two rows have the same category and x value, only the first has a
 *  point.
 */
export function getRowPoints<Datum, TCategoricalValue extends DataValue>({
  series,
}: StackedAreaConfig<
  Datum,
  TCategoricalValue
>): StackedAreaRowPoint<TCategoricalValue>[] {
  return series.flatMap((area, seriesIndex) =>
    area.flatMap((point) =>
      point.i === undefined ? [] : [{ index: point.i, point, seriesIndex }]
    )
  );
}

/**
 * Returns the points at the same x value as a point, itself included. Dates are the same if their
 *  times are.
 */
export function getPointsAtSameX<TCategoricalValue extends DataValue>(
  points: readonly StackedAreaRowPoint<TCategoricalValue>[],
  { point }: StackedAreaRowPoint<TCategoricalValue>
): StackedAreaRowPoint<TCategoricalValue>[] {
  const x = Number(point.data[0]);
  return points.filter((other) => Number(other.point.data[0]) === x);
}
