import { Directive, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { requireLayoutValue } from '../../../charts/chart/require-layout-value';
import {
  MapChartAttributeProperties,
  MapChartScalesService,
} from '../../../charts/map-chart/map-chart-scales.service';
import { ResolvedAttributeDimension } from '../../../geographies/config/layers/attribute-data-layer/dimensions/attribute-data/attribute-dimension-spec';
import { PrimaryMarks } from '../../primary-marks/primary-marks';

/**
 * @internal
 */
@Directive()
export abstract class MapPrimaryMarks<Datum, TPrimaryMarksConfig>
  extends PrimaryMarks<Datum, TPrimaryMarksConfig>
  implements OnInit
{
  attributeDataConfig: ResolvedAttributeDimension;
  attributeDataScale: MapChartAttributeProperties['scale'];
  protected readonly chartScales = inject(MapChartScalesService);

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
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ config, scale }) => {
        if (!config || !scale) {
          return;
        }
        this.attributeDataConfig = config;
        this.attributeDataScale = scale;
        this.drawMarks();
        this.changeDetectorRef.markForCheck();
      });
  }

  getTransitionDuration(): number {
    return requireLayoutValue(
      this.layout.transitionDuration(),
      'transition duration'
    );
  }
}
