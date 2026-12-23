import { DestroyRef, Directive, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { requireLayoutValue } from '../../../charts/chart/require-layout-value';
import {
  XyChartScales,
  XyChartScalesReader,
  XyChartScalesService,
} from '../../../charts/xy-chart/xy-chart-scales.service';
import { AuxMarks } from '../../aux-marks/aux-marks';
import { DataMarksConfig, MarksConfig } from '../../config/marks-config';
import { XyMarks } from '../xy-marks';

@Directive()
export abstract class XyAuxMarks<
  Datum,
  TMarksConfig extends MarksConfig | DataMarksConfig<Datum>,
>
  extends AuxMarks<Datum, TMarksConfig>
  implements OnInit, XyMarks
{
  scales: XyChartScales;
  readonly chartScales: XyChartScalesReader = inject(XyChartScalesService);
  public destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.subscribeToScales();
  }

  subscribeToScales(): void {
    this.chartScales.scales$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        filter((scales) => !!scales.x && !!scales.y)
      )
      .subscribe((scales): void => {
        this.scales = scales;
        this.drawMarks();
        this.changeDetectorRef.markForCheck();
      });
  }

  getTransitionDuration(): number {
    return this.scales.useTransition
      ? requireLayoutValue(
          this.layout.transitionDuration(),
          'transition duration'
        )
      : 0;
  }
}
