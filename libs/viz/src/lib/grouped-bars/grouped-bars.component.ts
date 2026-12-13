import {
  ChangeDetectionStrategy,
  Component,
  Input,
  ViewEncapsulation,
} from '@angular/core';
import { ScaleBand, scaleBand } from 'd3';
import { BarDatum, BARS, BarsComponent } from '../bars/bars.component';
import { getBandwidth } from '../core/types/scale';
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
    '[class]': 'config.marksClass',
    '[style.mixBlendMode]': 'config.mixBlendMode',
  },
})
export class GroupedBarsComponent<
  Datum,
  TOrdinalValue extends DataValue,
> extends BarsComponent<Datum, TOrdinalValue> {
  @Input('config') override config: GroupedBarsConfig<Datum, TOrdinalValue>;
  groupScale: ScaleBand<string>;

  override drawMarks(): void {
    this.setGroupScale();
    super.drawMarks();
  }

  setGroupScale(): void {
    if (this.config.dimensions.ordinal === 'x') {
      this.groupScale = scaleBand(this.config.color.calculatedDomain, [
        0,
        getBandwidth(this.scales.x),
      ]).padding(this.config.intraGroupPadding);
    } else {
      this.groupScale = scaleBand(this.config.color.calculatedDomain, [
        getBandwidth(this.scales.y),
        0,
      ]).padding(this.config.intraGroupPadding);
    }
  }

  override getBarXOrdinal(d: BarDatum<TOrdinalValue>): number {
    return this.ordinalScale(d.ordinal) + this.groupScale(d.color);
  }

  override getBarY(d: BarDatum<TOrdinalValue>): number {
    if (this.config.dimensions.ordinal === 'x') {
      return this.getBarYQuantitative(d);
    } else {
      return this.getBarYOrdinal(d);
    }
  }

  override getBarYOrdinal(d: BarDatum<TOrdinalValue>): number {
    return this.ordinalScale(d.ordinal) + this.groupScale(d.color);
  }

  override getBarWidthOrdinal(): number {
    return this.groupScale.bandwidth();
  }

  override getBarHeightOrdinal(): number {
    return this.groupScale.bandwidth();
  }
}
