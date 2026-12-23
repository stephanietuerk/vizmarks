import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
  OnInit,
  ViewEncapsulation,
} from '@angular/core';
import {
  BarsConfig,
  ChartConfig,
  VicBarsConfigBuilder,
  VicBarsModule,
  VicChartConfigBuilder,
  VicChartModule,
  VicXQuantitativeAxisConfig,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicYCategoricalAxisConfig,
  VicYCategoricalAxisConfigBuilder,
} from 'vizmarks';

export interface MetroUnemploymentDatum {
  division: string;
  date: Date;
  value: number;
}

@Component({
  selector: 'app-quick-start-example',
  imports: [CommonModule, VicChartModule, VicBarsModule, VicXyAxisModule],
  providers: [
    VicChartConfigBuilder,
    VicBarsConfigBuilder,
    VicXQuantitativeAxisConfigBuilder,
    VicYCategoricalAxisConfigBuilder,
  ],
  templateUrl: './quick-start-example.component.html',
  styleUrl: './quick-start-example.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class QuickStartExampleComponent implements OnInit {
  @Input() data: MetroUnemploymentDatum[];
  chartConfig: ChartConfig;
  barsConfig: BarsConfig<MetroUnemploymentDatum, string>;
  xAxisConfig: VicXQuantitativeAxisConfig<number>;
  yAxisConfig: VicYCategoricalAxisConfig<string>;
  private chart = inject(VicChartConfigBuilder);
  private bars = inject(VicBarsConfigBuilder<MetroUnemploymentDatum, string>);
  private xQuantitativeAxis = inject(VicXQuantitativeAxisConfigBuilder<number>);
  private yCategoricalAxis = inject(VicYCategoricalAxisConfigBuilder<string>);

  ngOnInit() {
    this.chartConfig = this.chart
      .margin({ top: 24, right: 24, bottom: 24, left: 160 })
      .getConfig();
    this.barsConfig = this.bars
      .data(this.data)
      .horizontal((bars) =>
        bars
          .x((dimension) => dimension.valueAccessor((d) => d.value))
          .y((dimension) => dimension.valueAccessor((d) => d.division))
      )
      .color((dimension) => dimension.range(['teal']))
      .getConfig();

    this.xAxisConfig = this.xQuantitativeAxis.getConfig();
    this.yAxisConfig = this.yCategoricalAxis
      .ticks((ticks) =>
        ticks.wrap((wrap) =>
          wrap.width(140).maintainYPosition(true).maintainXPosition(true)
        )
      )
      .getConfig();
  }
}
