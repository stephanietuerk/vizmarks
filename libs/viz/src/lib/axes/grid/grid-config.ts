import { Stroke } from '../../stroke/stroke';

export interface Grid {
  readonly filter: (i: number) => boolean;
  readonly stroke: Stroke;
}
