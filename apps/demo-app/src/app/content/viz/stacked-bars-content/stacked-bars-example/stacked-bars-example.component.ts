import { CommonModule } from '@angular/common';
import {
  Component,
  inject,
  OnInit,
  ViewEncapsulation,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  ChartConfig,
  ElementSpacing,
  StackedBarsConfig,
  VicChartConfigBuilder,
  VicChartModule,
  VicHtmlTooltipModule,
  VicHtmlTooltipTemplateConfigBuilder,
  VicStackedBarsConfigBuilder,
  VicStackedBarsModule,
  VicXOrdinalAxisConfig,
  VicXOrdinalAxisConfigBuilder,
  VicXyAxisModule,
  VicXyBackgroundModule,
  VicYQuantitativeAxisConfig,
  VicYQuantitativeAxisConfigBuilder,
} from 'vizmarks';
import { IndustryUnemploymentDatum } from 'apps/demo-app/src/app/core/models/data';
import { DataService } from 'apps/demo-app/src/app/core/services/data.service';
import { filter, map, Observable } from 'rxjs';

interface ViewModel {
  chartConfig: ChartConfig;
  dataConfig: StackedBarsConfig<IndustryUnemploymentDatum, Date>;
  xAxisConfig: VicXOrdinalAxisConfig<Date>;
  yAxisConfig: VicYQuantitativeAxisConfig<number>;
}

@Component({
  selector: 'app-stacked-bars-example',
  imports: [
    CommonModule,
    VicChartModule,
    VicStackedBarsModule,
    VicXyBackgroundModule,
    VicXyAxisModule,
    VicHtmlTooltipModule,
  ],
  templateUrl: './stacked-bars-example.component.html',
  styleUrls: ['./stacked-bars-example.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [
    VicChartConfigBuilder,
    VicStackedBarsConfigBuilder,
    VicXOrdinalAxisConfigBuilder,
    VicYQuantitativeAxisConfigBuilder,
    VicHtmlTooltipTemplateConfigBuilder,
  ],
})
export class StackedBarsExampleComponent implements OnInit {
  vm$: Observable<ViewModel>;
  margin: ElementSpacing = {
    top: 8,
    right: 0,
    bottom: 36,
    left: 64,
  };
  folderName = 'stacked-bars-example';
  tooltipOptions = inject(VicHtmlTooltipTemplateConfigBuilder)
    .anchor('pointer')
    .pinOnClick(true)
    .getConfig();
  private dataService = inject(DataService);
  private chart = inject(VicChartConfigBuilder);
  private stackedBars = inject(
    VicStackedBarsConfigBuilder<IndustryUnemploymentDatum, Date>
  );
  private xAxisOrdinal = inject(VicXOrdinalAxisConfigBuilder<Date>);
  private yAxisQuantitative = inject(VicYQuantitativeAxisConfigBuilder<number>);

  ngOnInit(): void {
    this.vm$ = this.dataService.industryUnemploymentData$.pipe(
      filter((x) => !!x),
      map((x) => this.getViewModel(x))
    );
  }

  getViewModel(data: IndustryUnemploymentDatum[]): ViewModel {
    const yearlyData = data.filter(
      (d) => d.date.getUTCDate() === 1 && d.date.getUTCMonth() === 0
    );
    const chartConfig = this.chart
      .margin({
        top: 8,
        right: 0,
        bottom: 36,
        left: 64,
      })
      .getConfig();
    const xAxisConfig = this.xAxisOrdinal
      .ticks((ticks) => ticks.format('%Y'))
      .getConfig();
    const yAxisConfig = this.yAxisQuantitative
      .ticks((ticks) => ticks.format(',.0f'))
      .getConfig();
    const dataConfig = this.stackedBars
      .data(yearlyData)
      .vertical((bars) =>
        bars
          .x((dimension) =>
            dimension
              .valueAccessor((d) => d.date)
              .formatFunction((d) => d.date.getFullYear().toString())
          )
          .y((dimension) => dimension.valueAccessor((d) => d.value))
      )
      .color((dimension) => dimension.valueAccessor((d) => d.industry))
      .getConfig();

    return {
      chartConfig,
      dataConfig,
      xAxisConfig,
      yAxisConfig,
    };
  }
}
