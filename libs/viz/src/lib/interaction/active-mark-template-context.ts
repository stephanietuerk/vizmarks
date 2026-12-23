import { Signal, computed } from '@angular/core';
import { MarkRecordFor } from './mark-record-for';
import { MarkRecord } from './mark-record';

/**
 * What a template that is shown for a mark receives. The mark record is read from a signal, so a
 *  view that is open is updated when it changes.
 */
export class ActiveMarkTemplateContext<TMarkRecord> {
  constructor(private readonly markRecord: Signal<TMarkRecord>) {}

  get $implicit(): TMarkRecord {
    return this.markRecord();
  }
}

/**
 * Narrows a signal of the interaction service to the marks of the marks component with a config.
 */
export function getMarkRecordOf<TConfig>(
  config: Signal<TConfig>,
  source: Signal<MarkRecord | null>
): Signal<MarkRecordFor<TConfig> | null> {
  return computed(() => {
    const markRecord = source();
    // The type of the config tells the type of the mark record; the compiler cannot check it.
    return markRecord && markRecord.config === config()
      ? (markRecord as MarkRecordFor<TConfig>)
      : null;
  });
}
