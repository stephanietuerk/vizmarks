/**
 * Returns a value of the chart's layout that exists once the chart has initialized, or throws if
 *  it does not exist yet.
 *
 * @param name What the value is, for the error message.
 */
export function requireLayoutValue<Value>(
  value: Value | null | undefined,
  name: string
): Value {
  if (value === null || value === undefined) {
    throw new Error(
      `The ${name} of the chart was read before the chart had initialized.`
    );
  }
  return value;
}
