import {
  ChangeDetectionStrategy,
  Component,
  Input,
  ViewEncapsulation,
} from '@angular/core';
import { BARS, BarsComponent } from '../bars/bars.component';
import { DataValue } from '../core/types/values';
import { VIC_PRIMARY_MARKS } from '../marks/primary-marks/primary-marks';
import { GroupedBarsConfig } from './config/grouped-bars-config';

@Component({
  selector: '[vic-primary-grouped-bars]',
  template: '',
  styleUrls: ['./grouped-bars.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: VIC_PRIMARY_MARKS, useExisting: GroupedBarsComponent },
    { provide: BARS, useExisting: GroupedBarsComponent },
  ],
  host: {
    '[class]': 'config.spec.marksClass',
    '[style.mixBlendMode]': 'config.spec.mixBlendMode',
  },
})
export class GroupedBarsComponent<
  Datum,
  TCategoricalValue extends DataValue,
> extends BarsComponent<Datum, TCategoricalValue> {
  @Input('config') override config: GroupedBarsConfig<Datum, TCategoricalValue>;
}
