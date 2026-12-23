import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
} from '@angular/core';
import { DataValue } from '../../core/types/values';
import { OrdinalAxis } from '../ordinal/ordinal-axis';
import { YAxisSide } from '../side/axis-side';

@Component({
  selector: '[vic-y-ordinal-axis]',
  template: '',
  styles: [
    `
      .vic-axis-y-ordinal .vic-axis-label {
        fill: currentColor;
      }
    `,
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class YOrdinalAxisComponent<
  Tick extends DataValue = DataValue,
> extends OrdinalAxis<Tick, YAxisSide> {}
