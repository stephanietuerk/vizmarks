import { MarkRecord } from './mark-record';

/** The properties of a mark record that do not depend on where the mark is drawn. */
export type MarkDescription<TMarkRecord extends MarkRecord> = Pick<
  TMarkRecord,
  'color' | 'datum' | 'formatted' | 'index' | 'values'
>;

/** A mark record before it is known which marks it shares a position with. */
export type UngroupedMarkRecord<TMarkRecord extends MarkRecord> = Omit<
  TMarkRecord,
  'group'
>;

/**
 * Makes records of marks that share a position into mark records that have each other as `group`.
 */
export function getGroup<TMarkRecord extends MarkRecord>(
  ungrouped: readonly UngroupedMarkRecord<TMarkRecord>[]
): readonly TMarkRecord[] {
  const group: TMarkRecord[] = [];
  // The compiler cannot tell that a generic record without `group` is complete once it has one.
  ungrouped.forEach((record) =>
    group.push({ ...record, group } as unknown as TMarkRecord)
  );
  return group;
}
