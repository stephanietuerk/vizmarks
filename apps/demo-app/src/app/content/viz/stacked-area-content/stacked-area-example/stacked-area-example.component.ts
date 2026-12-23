import { CommonModule } from '@angular/common';
import {
  Component,
  inject,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  ChartConfig,
  ElementSpacing,
  InteractionTemplateDirective,
  StackedAreaConfig,
  VicChartConfigBuilder,
  VicChartModule,
  VicHtmlTooltipModule,
  VicHtmlTooltipConfigBuilder,
  VicStackedAreaConfigBuilder,
  VicStackedAreaModule,
  VicXDateAxisConfig,
  VicXDateAxisConfigBuilder,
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
  dataConfig: StackedAreaConfig<IndustryUnemploymentDatum, string>;
  xAxisConfig: VicXDateAxisConfig;
  yAxisConfig: VicYQuantitativeAxisConfig<number>;
}

@Component({
  selector: 'app-stacked-area-example',
  imports: [
    CommonModule,
    InteractionTemplateDirective,
    VicChartModule,
    VicStackedAreaModule,
    VicXyBackgroundModule,
    VicXyAxisModule,
    VicHtmlTooltipModule,
  ],
  templateUrl: './stacked-area-example.component.html',
  styleUrls: ['./stacked-area-example.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [
    VicChartConfigBuilder,
    VicStackedAreaConfigBuilder,
    VicXDateAxisConfigBuilder,
    VicYQuantitativeAxisConfigBuilder,
    VicHtmlTooltipConfigBuilder,
  ],
})
export class StackedAreaExampleComponent implements OnInit {
  vm$: Observable<ViewModel>;
  margin: ElementSpacing = {
    top: 8,
    right: 12,
    bottom: 36,
    left: 64,
  };
  folderName = 'stacked-area-example';
  private dataService = inject(DataService);
  private chart = inject(VicChartConfigBuilder);
  private stackedArea = inject(
    VicStackedAreaConfigBuilder<IndustryUnemploymentDatum, string>
  );
  private xAxisDate = inject(VicXDateAxisConfigBuilder);
  private yAxisQuantitative = inject(VicYQuantitativeAxisConfigBuilder<number>);
  tooltipOptions = inject(VicHtmlTooltipConfigBuilder)
    // The top of the chart, at the x value of the hovered datum
    .anchor(({ anchor }) => ({ x: anchor.x, y: this.margin.top }))
    .size((size) => size.minWidth(130))
    .offset({ y: 8 })
    .getConfig();

  ngOnInit(): void {
    this.vm$ = this.dataService.industryUnemploymentData$.pipe(
      filter((x) => !!x),
      map((x) => this.getViewModel(x))
    );
  }

  getViewModel(data: IndustryUnemploymentDatum[]): ViewModel {
    const chartConfig = this.chart.margin(this.margin).getConfig();
    const xAxisConfig = this.xAxisDate
      .ticks((ticks) => ticks.format('%Y'))
      .getConfig();
    const yAxisConfig = this.yAxisQuantitative
      .ticks((ticks) => ticks.format(',.0f'))
      .getConfig();
    const dataConfig = this.stackedArea
      .data(data)
      .xDate((dimension) => dimension.valueAccessor((d) => d.date))
      .y((dimension) => dimension.valueAccessor((d) => d.value))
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
