import { SvgTextWrap } from '../../svg-text-wrap/svg-text-wrap';

export interface AxisLabel {
  readonly anchor: 'start' | 'middle' | 'end';
  readonly offset: { readonly x: number; readonly y: number };
  readonly position: 'start' | 'middle' | 'end';
  readonly text: string | undefined;
  readonly wrap: SvgTextWrap | undefined;
}
