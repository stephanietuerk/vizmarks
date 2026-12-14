import { FillDefinition } from '../../../data-dimensions';

/** What the user asked for of the fills under lines. */
export interface AreaFills<Datum> {
  readonly display: (category: string) => boolean;
  readonly opacity: number;
  readonly customFills: readonly FillDefinition<Datum>[] | undefined;
  readonly color: ((d: Datum) => string) | undefined;
}
