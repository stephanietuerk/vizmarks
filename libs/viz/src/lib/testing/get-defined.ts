/** Returns a value that a test needs, or throws if it is null or undefined. */
export function getDefined<Value>(value: Value | null | undefined): Value {
  if (value === null || value === undefined) {
    throw new Error(`Expected the test to have a value, but it is ${value}.`);
  }
  return value;
}
