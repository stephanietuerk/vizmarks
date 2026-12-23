import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  ViewEncapsulation,
} from '@angular/core';
import {
  ChartConfig,
  DotsConfig,
  DotsDefaultStyles,
  VicChartConfigBuilder,
  VicChartModule,
  VicDotsConfigBuilder,
  VicDotsModule,
  VicHtmlTooltipModule,
  VicHtmlTooltipTemplateConfigBuilder,
  VicXQuantitativeAxisConfig,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicXyBackgroundModule,
  VicYQuantitativeAxisConfig,
  VicYQuantitativeAxisConfigBuilder,
} from 'vizmarks';
import { WeatherDatum } from 'apps/demo-app/src/app/core/models/data';
import { DataService } from 'apps/demo-app/src/app/core/services/data.service';
import { map, Observable } from 'rxjs';

interface ViewModel {
  chartConfig: ChartConfig;
  dataConfig: DotsConfig<WeatherDatum>;
  xAxisConfig: VicXQuantitativeAxisConfig<number>;
  yAxisConfig: VicYQuantitativeAxisConfig<number>;
}

@Component({
  selector: 'app-dots-example',
  imports: [
    CommonModule,
    VicChartModule,
    VicDotsModule,
    VicXyBackgroundModule,
    VicXyAxisModule,
    VicHtmlTooltipModule,
  ],
  providers: [
    VicChartConfigBuilder,
    VicDotsConfigBuilder,
    VicXQuantitativeAxisConfigBuilder,
    VicYQuantitativeAxisConfigBuilder,
    VicHtmlTooltipTemplateConfigBuilder,
  ],
  templateUrl: './dots-example.component.html',
  styleUrl: './dots-example.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class DotsExampleComponent implements OnInit {
  vm$: Observable<ViewModel>;
  actions = [new DotsDefaultStyles<WeatherDatum>()];
  tooltipOptions = inject(VicHtmlTooltipTemplateConfigBuilder)
    .anchor('pointer')
    .pinOnClick(true)
    .getConfig();
  private dataService = inject(DataService);
  private chart = inject(VicChartConfigBuilder);
  private dots = inject(VicDotsConfigBuilder<WeatherDatum>);
  private xQuantitativeAxis = inject(VicXQuantitativeAxisConfigBuilder<number>);
  private yQuantitativeAxis = inject(VicYQuantitativeAxisConfigBuilder<number>);

  ngOnInit(): void {
    this.vm$ = this.dataService.weatherData$.pipe(
      map((data) => this.getViewModel(data))
    );
  }

  getViewModel(data: WeatherDatum[]): ViewModel {
    const chartConfig = this.chart
      .margin({
        top: 36,
        right: 0,
        bottom: 32,
        left: 60,
      })
      .getConfig();

    const xAxisConfig = this.xQuantitativeAxis
      .ticks((ticks) => ticks.format('.1f'))
      .getConfig();
    const yAxisConfig = this.yQuantitativeAxis
      .ticks((ticks) => ticks.format('.1f'))
      .baseline((baseline) => baseline.zeroBaseline({ dasharray: 'none' }))
      .getConfig();

    const dataConfig = this.dots
      .data(data.filter((x) => x.date.getFullYear() === 2012))
      .fillCategorical((fillCategorical) =>
        fillCategorical
          .valueAccessor((d) => d.location)
          .range(['#2cafb0', '#a560cc'])
      )
      .radiusQuantitative((radiusQuantitative) =>
        radiusQuantitative.valueAccessor((d) => d.wind).range([2, 8])
      )
      .xQuantitative((xQuantitative) =>
        xQuantitative.valueAccessor((d) => d.tempMax)
      )
      .yQuantitative((yQuantitative) =>
        yQuantitative.valueAccessor((d) => d.precipitation)
      )
      .getConfig();

    return {
      chartConfig,
      dataConfig,
      xAxisConfig,
      yAxisConfig,
    };
  }
}
