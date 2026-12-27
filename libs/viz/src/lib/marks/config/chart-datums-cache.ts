import { DataValue } from '../../core/types/values';

/**
 * Keeps what a pure function returns for a config and the value of one chart, so that several
 *  charts that bind one config compute a chart's datums once for each value.
 *
 * The results are held outside the config, which stays plain data, and they are released with
 *  the config. Dates are the same value if their times are.
 */
export class ChartDatumsCache<TResult> {
  private readonly results = new WeakMap<object, Map<unknown, TResult>>();

  /** Returns the result for a config and a chart's value, and calls `compute` only the first time. */
  get(
    config: object,
    multiple: DataValue | undefined,
    compute: () => TResult
  ): TResult {
    let resultsByValue = this.results.get(config);
    if (!resultsByValue) {
      resultsByValue = new Map();
      this.results.set(config, resultsByValue);
    }
    const key = multiple instanceof Date ? multiple.getTime() : multiple;
    if (!resultsByValue.has(key)) {
      resultsByValue.set(key, compute());
    }
    return resultsByValue.get(key) as TResult;
  }
}
