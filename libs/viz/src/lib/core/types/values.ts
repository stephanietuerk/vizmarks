export enum ValueExtent {
  max = 'max',
  min = 'min',
}

export type ContinuousValue = number | Date;

export type DataValue = number | string | Date;

export type VisualValue = number | string;

/** What an accessor for number values can return for a row, where null and undefined are missing values. */
export type NumberValue = number | null | undefined;

/** What an accessor for date values can return for a row, where null and undefined are missing values. */
export type DateValue = Date | null | undefined;
