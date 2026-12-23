/** A type whose properties, and the properties of the objects it holds, are all optional. */
export type DeepPartial<T> = {
  [Key in keyof T]?: T[Key] extends object ? DeepPartial<T[Key]> : T[Key];
};

/**
 * Returns a copy of `target` with the properties of `source` applied to it.
 *
 * If a property is an object in both, the two are merged. Otherwise the value from `source` is used, including a value of `undefined`. Arrays are replaced, not merged.
 */
export function deepMerge<T>(target: T, source: DeepPartial<NoInfer<T>>): T {
  const output = Object.assign({}, target);
  if (isObject(target) && isObject(source)) {
    Object.entries(source).forEach(([key, value]) => {
      const existing = target[key];
      Object.assign(output, {
        [key]:
          isObject(existing) && isObject(value)
            ? deepMerge(existing, value)
            : value,
      });
    });
  }
  return output;
}

function isObject(item: unknown): item is Record<string, unknown> {
  return typeof item === 'object' && item !== null && !Array.isArray(item);
}
