import { Directive, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import {
  MapChartAttributeProperties,
  MapChartScalesService,
} from '../../../charts/map-chart/map-chart-scales.service';
import { VicAttributeDataDimensionConfig } from '../../../geographies/config/layers/attribute-data-layer/dimensions/attribute-data-bin-types';
import { MarksConfig } from '../../config/marks-config';
import { PrimaryMarks } from '../../primary-marks/primary-marks';

/**
 * @internal
 */
@Directive()
export abstract class MapPrimaryMarks<
  Datum,
  TPrimaryMarksConfig extends MarksConfig,
>
  extends PrimaryMarks<Datum, TPrimaryMarksConfig>
  implements OnInit
{
  attributeDataConfig: VicAttributeDataDimensionConfig<Datum>;
  attributeDataScale: MapChartAttributeProperties<Datum>['scale'];
  protected readonly chartScales = inject<MapChartScalesService<Datum>>(
    MapChartScalesService
  );

  ngOnInit(): void {
    this.subscribeToRanges();
    this.subscribeToAttributeDataProperties();
  }

  subscribeToRanges(): void {
    this.layout.ranges$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        filter((ranges) => !!ranges)
      )
      .subscribe((ranges) => {
        this.ranges = ranges;
        if (this.attributeDataScale && this.attributeDataConfig) {
          this.setChartScalesFromRanges(false);
          this.drawMarks();
        } else {
          this.initFromConfig();
        }
        this.changeDetectorRef.markForCheck();
      });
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
