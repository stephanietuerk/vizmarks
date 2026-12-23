import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
} from '@angular/core';
import { DataValue } from '../../core/types/values';
import { OrdinalAxis } from '../ordinal/ordinal-axis';
import { XAxisSide } from '../side/axis-side';

@Component({
  selector: '[vic-x-ordinal-axis]',
  template: '',
  styles: [
    `
      .vic-axis-x-ordinal .vic-axis-label {
        fill: currentColor;
      }
    `,
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class XOrdinalAxisComponent<
  Tick extends DataValue = DataValue,
> extends OrdinalAxis<Tick, XAxisSide> {}
