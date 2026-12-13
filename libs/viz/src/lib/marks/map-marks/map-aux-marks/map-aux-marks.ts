import { DestroyRef, Directive, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import {
  MapChartAttributeProperties,
  MapChartScalesReader,
  MapChartScalesService,
} from '../../../charts/map-chart/map-chart-scales.service';
import { VicAttributeDataDimensionConfig } from '../../../geographies';
import { AuxMarks } from '../../aux-marks/aux-marks';
import { MarksConfig } from '../../config/marks-config';

@Directive()
export abstract class VicMapAuxMarks<Datum, TMarksConfig extends MarksConfig>
  extends AuxMarks<Datum, TMarksConfig>
  implements OnInit
{
  attributeDataConfig: VicAttributeDataDimensionConfig<Datum>;
  attributeDataScale: MapChartAttributeProperties<Datum>['scale'];
  readonly chartScales: MapChartScalesReader<Datum> = inject<
    MapChartScalesService<Datum>
  >(MapChartScalesService);
  destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.subscribeToAttributeDataProperties();
  }

  subscribeToAttributeDataProperties(): void {
    this.chartScales.attributeProperties$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        filter((properties) => !!properties.scale && !!properties.config)
      )
      .subscribe((properties) => {
        this.attributeDataConfig = properties.config;
        this.attributeDataScale = properties.scale;
        this.drawMarks();
        this.changeDetectorRef.markForCheck();
      });
  }

  getTransitionDuration(): number {
    return this.layout.transitionDuration();
  }
}
