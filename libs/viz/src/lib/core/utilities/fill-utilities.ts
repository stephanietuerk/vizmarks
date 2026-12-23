import { FillDefinition } from '../../fill-definitions/fill-definitions';

/**
 * @internal
 */
export class FillUtilities {
  static getFill<Datum>(
    datum: Datum,
    defaultColor: string,
    patterns: readonly FillDefinition<Datum>[] | undefined
  ): string {
    if (patterns) {
      patterns.forEach((pattern: FillDefinition<Datum>) => {
        if (pattern.shouldApply(datum)) {
          defaultColor = `url(#${pattern.defId})`;
        }
      });
    }
    return defaultColor;
  }
}
