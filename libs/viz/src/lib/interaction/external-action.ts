/**
 * Changes the marks that are drawn in response to a piece of state from outside the chart, for
 *  example, highlighting the line whose legend entry is hovered. Given to a marks component
 *  in its `externalActions` input, and applied while the component's `external` input has a value.
 *
 * External actions are applied before the component's `actions`, so where both set the same style
 *  of the same element, `actions` decide.
 */
export interface ExternalAction<TExternal, TMarks> {
  /**
   * Runs when `external` gets a value, when the marks component draws while there is one, and when
   *  the mark or the state that the component's `actions` follow changes. If the action has already
   *  been applied, `remove` runs first.
   *
   * @param external The value of the component's `external` input, which is never null or
   *  undefined.
   * @param marks The marks component, for its selections and its config.
   */
  apply(external: TExternal, marks: TMarks): void;

  /**
   * Undoes `apply`. Runs before the action is applied again, when `external` becomes null or
   *  undefined, and when the marks component is destroyed.
   */
  remove(marks: TMarks): void;
}

/**
 * An external action that can take every value of `TExternal`. The type of the marks'
 *  `externalActions` input.
 *
 * TypeScript lets an `ExternalAction<string>` pass for an `ExternalAction<string | number>`,
 *  because `apply` is a method. Here `apply` is also a property, whose parameters it compares
 *  strictly. The type of `external` is not inferred from `TMarks`, which names it too.
 */
export type ExternalActionFor<TExternal, TMarks> = ExternalAction<
  TExternal,
  NoInfer<TMarks>
> & { readonly apply: (external: TExternal, marks: never) => void };
