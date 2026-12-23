import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
  OnInit,
} from '@angular/core';
import {
  BarsConfig,
  ChartConfig,
  ElementSpacing,
  RulesConfig,
  VicBarsConfigBuilder,
  VicBarsModule,
  VicChartConfigBuilder,
  VicChartModule,
  VicRulesConfigBuilder,
  VicRulesModule,
  VicXOrdinalAxisConfig,
  VicXOrdinalAxisConfigBuilder,
  VicXQuantitativeAxisConfig,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicXyBackgroundModule,
  VicYOrdinalAxisConfig,
  VicYOrdinalAxisConfigBuilder,
  VicYQuantitativeAxisConfig,
  VicYQuantitativeAxisConfigBuilder,
} from 'vizmarks';
import { cloneDeep } from 'lodash-es';
import {
  LocationCategoryDatum,
  statesElectionData,
  statesElectionDataPosNeg,
} from '../../data/location-category-data';

/** The axes that match the orientation of the bars. */
type BarsAxes =
  | {
      orientation: 'horizontal';
      x: VicXQuantitativeAxisConfig<number>;
      y: VicYOrdinalAxisConfig<string>;
    }
  | {
      orientation: 'vertical';
      x: VicXOrdinalAxisConfig<string>;
      y: VicYQuantitativeAxisConfig<number>;
    };

interface ViewModel {
  chartConfig: ChartConfig;
  dataConfig: BarsConfig<LocationCategoryDatum, string>;
  axes: BarsAxes;
  rulesConfig: RulesConfig<string> | null;
}

@Component({
  selector: 'app-bars-simple-states-example',
  imports: [
    CommonModule,
    VicChartModule,
    VicBarsModule,
    VicXyBackgroundModule,
    VicXyAxisModule,
    VicRulesModule,
  ],
  templateUrl: './bars-simple-states-example.component.html',
  styleUrl: './bars-simple-states-example.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    VicChartConfigBuilder,
    VicBarsConfigBuilder,
    VicXOrdinalAxisConfigBuilder,
    VicXQuantitativeAxisConfigBuilder,
    VicYOrdinalAxisConfigBuilder,
    VicYQuantitativeAxisConfigBuilder,
  ],
})
export class BarsSimpleStatesExampleComponent implements OnInit {
  @Input() orientation: 'horizontal' | 'vertical' = 'horizontal';
  @Input() margin: ElementSpacing = {
    top: 0,
    right: 0,
    bottom: 24,
    left: 80,
  };
  @Input() width = 400;
  @Input() height = 160;
  @Input() useLabels = false;
  @Input() useBackgrounds = false;
  @Input() usePosNegData = false;
  @Input() useLongLabelsAndWrap = false;
  /** A state at which to draw a rule across the bars, on the ordinal axis. */
  @Input() ordinalRule: string | null = null;
  vm: ViewModel;
  private chart = inject(VicChartConfigBuilder);
  private bars = inject(VicBarsConfigBuilder<LocationCategoryDatum, string>);
  private xOrdinalAxis = inject(VicXOrdinalAxisConfigBuilder<string>);
  private xQuantitativeAxis = inject(VicXQuantitativeAxisConfigBuilder<number>);
  private yOrdinalAxis = inject(VicYOrdinalAxisConfigBuilder<string>);
  private yQuantitativeAxis = inject(VicYQuantitativeAxisConfigBuilder<number>);

  ngOnInit(): void {
    this.getViewModel();
  }

  getViewModel(): void {
    let axes: BarsAxes;

    const chartConfig = this.chart
      .margin(this.margin)
      .maxHeight(this.height)
      .maxWidth(this.width)
      .scalingStrategy(this.useLongLabelsAndWrap ? 'fixed' : 'responsive-width')
      .getConfig();

    if (this.orientation === 'horizontal') {
      this.yOrdinalAxis.ticks((ticks) => ticks.marksDisplay(false));
      if (this.useLongLabelsAndWrap) {
        this.yOrdinalAxis.ticks((ticks) =>
          ticks.wrap((wrap) => wrap.width(120))
        );
      }
      const x = this.xQuantitativeAxis
        .ticks((ticks) =>
          ticks.format(this.usePosNegData ? '.1%' : '.0%').count(5)
        )
        .label((label) =>
          label.text('Percentage of Population').offset({ y: 12 })
        )
        .getConfig();
      axes = { orientation: 'horizontal', x, y: this.yOrdinalAxis.getConfig() };
    } else {
      this.xOrdinalAxis.ticks((ticks) => ticks.marksDisplay(false));
      if (!this.useLongLabelsAndWrap) {
        this.xOrdinalAxis.ticks((ticks) =>
          ticks.format((state) => this.getStateAbbreviation(state))
        );
      } else {
        this.xOrdinalAxis.ticks((ticks) =>
          ticks.wrap((wrap) => wrap.width(100))
        );
      }
      const y = this.yQuantitativeAxis
        .ticks((ticks) =>
          ticks.format(this.usePosNegData ? '.1%' : '.0%').count(5)
        )
        .label((label) => label.text('Percentage of Population'))
        .getConfig();
      axes = { orientation: 'vertical', x: this.xOrdinalAxis.getConfig(), y };
    }

    let chartData = this.usePosNegData
      ? statesElectionDataPosNeg.filter((d) => d.category === '2020')
      : statesElectionData.filter((d) => d.category === 'D');

    chartData = chartData.slice().sort((a, b) => b.value - a.value);

    chartData = this.useLongLabelsAndWrap
      ? cloneDeep(chartData).map((d) => {
          if (d.location === 'Nevada') {
            d.location = 'Nevada, a state in the Mountain West';
          } else if (d.location === 'Wisconsin') {
            d.location = 'Wisconsin, a state in the Midwest';
          } else if (d.location === 'North Carolina') {
            d.location = 'North Carolina, a state in the South';
          } else if (d.location === 'Georgia') {
            d.location = 'Georgia, a state in the South';
          } else if (d.location === 'Pennsylvania') {
            d.location = 'Pennsylvania, a state in the Mid-Atlantic';
          } else if (d.location === 'Michigan') {
            d.location = 'Michigan, a state in the Midwest';
          } else if (d.location === 'Arizona') {
            d.location = 'Arizona, a state in the Southwest';
          }
          return d;
        })
      : cloneDeep(chartData);

    const dataConfig = this.bars
      .data(chartData)
      .horizontal(
        this.orientation === 'horizontal'
          ? (bars) =>
              bars
                .x((x) =>
                  x
                    .valueAccessor((d) => d.value)
                    .domainPaddingRoundUpToInterval(() => 0.2)
                    .formatSpecifier('.0%')
                )
                .y((y) => y.valueAccessor((d) => d.location))
          : null
      )
      .vertical(
        this.orientation === 'vertical'
          ? (bars) =>
              bars
                .x((x) => x.valueAccessor((d) => d.location))
                .y((y) =>
                  y
                    .valueAccessor((d) => d.value)
                    .domainPaddingRoundUpToInterval(() => 0.2)
                    .formatSpecifier('.0%')
                )
          : null
      )
      .backgrounds(this.useBackgrounds ? undefined : null)
      .labels(this.useLabels ? (labels) => labels.display(true) : null)
      .color((color) => color.range(['royalblue']))
      .getConfig();

    // example: a rule on the ordinal scale, across the band of one state
    const rulesConfig =
      this.ordinalRule === null
        ? null
        : new VicRulesConfigBuilder<string>()
            .orientation(this.orientation)
            .data([this.ordinalRule])
            .color('crimson')
            .stroke((stroke) => stroke.dasharray('4 2'))
            .getConfig();

    this.vm = {
      chartConfig,
      dataConfig,
      axes,
      rulesConfig,
    };
  }

  getStateAbbreviation(state: string): string {
    const datum = statesElectionData.find((d) => d.location === state);
    if (!datum) {
      throw new Error(`No abbreviation found for the state "${state}".`);
    }
    return datum.locationAbbrev;
  }
}
