import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import {
  BarsConfig,
  BarsHost,
  BarsHoverEmitTooltipData,
  BarsHoverMoveEmitTooltipData,
  BarsInteractionOutput,
  ChartConfig,
  DEFAULT_TOOLTIP_Y_OFFSET,
  EventAction,
  HoverMoveAction,
  HtmlTooltipConfig,
  VicBarsConfigBuilder,
  VicBarsModule,
  VicChartConfigBuilder,
  VicChartModule,
  VicHtmlTooltipConfigBuilder,
  VicHtmlTooltipModule,
  VicXOrdinalAxisConfig,
  VicXOrdinalAxisConfigBuilder,
  VicXQuantitativeAxisConfig,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicYOrdinalAxisConfig,
  VicYOrdinalAxisConfigBuilder,
  VicYQuantitativeAxisConfig,
  VicYQuantitativeAxisConfigBuilder,
} from 'vizmarks';
import 'cypress-real-events';
import { format, max } from 'd3';
import { beforeEach, cy, describe, expect, it } from 'local-cypress';
import { cloneDeep } from 'lodash-es';
import { BehaviorSubject } from 'rxjs';
import {
  countryFactsData,
  CountryFactsDatum,
} from '../testing/data/country-area-continent';
import { getDefined } from '../testing/get-defined';

// Cypress will get the tick elements before d3 has set the text value of the elements,
// because d3 creates the elements and sets the text value in a transition).
// This wait time is necessary to ensure that the text value of the tick elements has been set by d3.
const axisTickTextWaitTime = 1000;

const horizontalMargin = { top: 36, right: 20, bottom: 4, left: 120 };
const verticalMargin = { top: 20, right: 20, bottom: 4, left: 40 };
const chartHeight = 400;
const chartWidth = 600;
type ElementAttributes = { attr: (name: string) => string | undefined };

const getXTransform = ($barGroup: ElementAttributes) => {
  const [x] = getDefined($barGroup.attr('transform'))
    .split('(')[1]
    .split(')')[0]
    .split(',');
  return parseFloat(x);
};
const getYTransform = ($barGroup: ElementAttributes) => {
  const [, y] = getDefined($barGroup.attr('transform'))
    .split('(')[1]
    .split(')')[0]
    .split(',');
  return parseFloat(y);
};

// Scaling a value and its negative can give sizes that differ by a floating-point rounding error.
const floatingPointTolerance = 1e-6;

const getBarSizes = (
  $bars: { toArray: () => Element[] },
  sizeAttr: 'width' | 'height'
): number[] =>
  $bars
    .toArray()
    .map((bar) => parseFloat(getDefined(bar.getAttribute(sizeAttr))));

const groupSelector = '.vic-bars-group';
const barSelector = '.vic-bars-bar';
const labelSelector = '.vic-bars-label';

// ***********************************************************
// Horizontal bar chart component set up
// ***********************************************************
@Component({
  selector: 'app-test-horizontal-bar',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g
          vic-x-quantitative-axis
          [config]="xQuantitativeAxisConfig"
        ></svg:g>
        <svg:g vic-y-ordinal-axis [config]="yOrdinalAxisConfig"></svg:g>
        <svg:g
          vic-primary-marks-bars
          [config]="barsConfig"
          vicBarsEvents
          [hoverMoveActions]="hoverMoveActions"
          (interactionOutput)="updateTooltipForNewOutput($event)"
        >
          <vic-html-tooltip
            [config]="tooltipConfig$ | async"
            [template]="htmlTooltip"
          ></vic-html-tooltip>
        </svg:g>
      </ng-container>
    </vic-xy-chart>

    <ng-template #htmlTooltip>
      @if ((tooltipData$ | async)?.values; as values) {
        <p class="x-value">{{ values.x }}</p>
        <p class="y-value">{{ values.y }}</p>
      }
    </ng-template>
  `,
  imports: [
    VicChartModule,
    VicBarsModule,
    VicXyAxisModule,
    VicHtmlTooltipModule,
    CommonModule,
  ],
})
class TestHorizontalBarsComponent {
  @Input() barsConfig: BarsConfig<CountryFactsDatum, string>;
  @Input() yOrdinalAxisConfig: VicYOrdinalAxisConfig<string>;
  @Input() xQuantitativeAxisConfig: VicXQuantitativeAxisConfig<number>;
  tooltipConfig: BehaviorSubject<HtmlTooltipConfig | null> =
    new BehaviorSubject<HtmlTooltipConfig | null>(null);
  tooltipConfig$ = this.tooltipConfig.asObservable();
  tooltipData: BehaviorSubject<BarsInteractionOutput<CountryFactsDatum> | null> =
    new BehaviorSubject<BarsInteractionOutput<CountryFactsDatum> | null>(null);
  tooltipData$ = this.tooltipData.asObservable();
  hoverMoveActions: HoverMoveAction<
    BarsHost<CountryFactsDatum, string>,
    BarsInteractionOutput<CountryFactsDatum>
  >[] = [new BarsHoverMoveEmitTooltipData()];
  chartConfig: ChartConfig = new VicChartConfigBuilder()
    .margin(horizontalMargin)
    .maxHeight(chartHeight)
    .maxWidth(chartWidth)
    .transitionDuration(0)
    .scalingStrategy('responsive-width')
    .getConfig();

  updateTooltipForNewOutput(
    data: BarsInteractionOutput<CountryFactsDatum> | null
  ): void {
    this.updateTooltipData(data);
    this.updateTooltipConfig(data);
  }

  updateTooltipData(
    data: BarsInteractionOutput<CountryFactsDatum> | null
  ): void {
    this.tooltipData.next(data);
  }

  updateTooltipConfig(
    data: BarsInteractionOutput<CountryFactsDatum> | null
  ): void {
    const config = new VicHtmlTooltipConfigBuilder()
      .positionFromOutput(data, data?.defaultPosition)
      .show(!!data)
      .getConfig();
    this.tooltipConfig.next(config);
  }
}

const mountHorizontalBarsComponent = (
  barsConfig: BarsConfig<CountryFactsDatum, string>
): void => {
  const xAxisConfig = new VicXQuantitativeAxisConfigBuilder<number>()
    .ticks((ticks) => ticks.format(',.0f'))
    .getConfig();
  const yAxisConfig = new VicYOrdinalAxisConfigBuilder().getConfig();

  cy.mount(TestHorizontalBarsComponent, {
    componentProperties: {
      barsConfig: barsConfig,
      xQuantitativeAxisConfig: xAxisConfig,
      yOrdinalAxisConfig: yAxisConfig,
    },
  });
};

// ***********************************************************
// Vertical bar chart component set up
// ***********************************************************
@Component({
  selector: 'app-test-vertical-bar',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g vic-x-ordinal-axis [config]="xOrdinalAxisConfig"></svg:g>
        <svg:g
          vic-y-quantitative-axis
          [config]="yQuantitativeAxisConfig"
        ></svg:g>
        <svg:g
          vic-primary-marks-bars
          [config]="barsConfig"
          vicBarsEvents
          [hoverActions]="hoverActions"
          (interactionOutput)="updateTooltipForNewOutput($event)"
        >
          <vic-html-tooltip
            [config]="tooltipConfig$ | async"
            [template]="htmlTooltip"
          ></vic-html-tooltip>
        </svg:g>
      </ng-container>
      <ng-template #htmlTooltip>
        <p>{{ (tooltipData$ | async)?.values.y }}</p>
      </ng-template>
    </vic-xy-chart>
  `,
  styles: [],
  imports: [
    VicChartModule,
    VicBarsModule,
    VicXyAxisModule,
    VicHtmlTooltipModule,
    CommonModule,
  ],
})
class TestVerticalBarsComponent {
  @Input() barsConfig: BarsConfig<CountryFactsDatum, string>;
  @Input() xOrdinalAxisConfig: VicXOrdinalAxisConfig<string>;
  @Input() yQuantitativeAxisConfig: VicYQuantitativeAxisConfig<number>;
  tooltipConfig: BehaviorSubject<HtmlTooltipConfig | null> =
    new BehaviorSubject<HtmlTooltipConfig | null>(null);
  tooltipConfig$ = this.tooltipConfig.asObservable();
  tooltipData: BehaviorSubject<BarsInteractionOutput<CountryFactsDatum> | null> =
    new BehaviorSubject<BarsInteractionOutput<CountryFactsDatum> | null>(null);
  tooltipData$ = this.tooltipData.asObservable();
  hoverActions: EventAction<BarsHost<CountryFactsDatum, string>>[] = [
    new BarsHoverEmitTooltipData(),
  ];
  chartConfig: ChartConfig = new VicChartConfigBuilder()
    .margin(verticalMargin)
    .maxHeight(chartHeight)
    .maxWidth(chartWidth)
    .transitionDuration(0)
    .scalingStrategy('responsive-width')
    .getConfig();

  updateTooltipForNewOutput(
    data: BarsInteractionOutput<CountryFactsDatum> | null
  ): void {
    this.updateTooltipData(data);
    this.updateTooltipConfig(data);
  }

  updateTooltipData(
    data: BarsInteractionOutput<CountryFactsDatum> | null
  ): void {
    this.tooltipData.next(data);
  }

  updateTooltipConfig(
    data: BarsInteractionOutput<CountryFactsDatum> | null
  ): void {
    const config = new VicHtmlTooltipConfigBuilder()
      .positionFromOutput(data)
      .show(!!data)
      .getConfig();
    this.tooltipConfig.next(config);
  }
}

const mountVerticalBarsComponent = (
  barsConfig: BarsConfig<CountryFactsDatum, string>
): void => {
  const xAxisConfig = new VicXOrdinalAxisConfigBuilder().getConfig();
  const yAxisConfig = new VicYQuantitativeAxisConfigBuilder<number>()
    .ticks((ticks) => ticks.format('.0f'))
    .getConfig();

  cy.mount(TestVerticalBarsComponent, {
    componentProperties: {
      barsConfig: barsConfig,
      xOrdinalAxisConfig: xAxisConfig,
      yQuantitativeAxisConfig: yAxisConfig,
    },
  });
};

function getHorizontalConfig(
  data: CountryFactsDatum[]
): BarsConfig<CountryFactsDatum, string> {
  return new VicBarsConfigBuilder<CountryFactsDatum, string>()
    .data(data)
    .horizontal((bars) =>
      bars
        .x((dimension) =>
          dimension.valueAccessor((d) => d.area).domainPaddingPixels()
        )
        .y((dimension) => dimension.valueAccessor((d) => d.country))
    )
    .labels((labels) => labels.display(true))
    .getConfig();
}

function getVerticalConfig(
  data: CountryFactsDatum[]
): BarsConfig<CountryFactsDatum, string> {
  return new VicBarsConfigBuilder<CountryFactsDatum, string>()
    .data(data)
    .vertical((bars) =>
      bars
        .y((dimension) =>
          dimension.valueAccessor((d) => d.area).domainPaddingPixels()
        )
        .x((dimension) => dimension.valueAccessor((d) => d.country))
    )
    .labels((labels) => labels.display(true))
    .getConfig();
}

// ***********************************************************
// Creating the correct bars in the correct order - functionality is agnostic to direction
// ***********************************************************
describe('it creates the correct bars in the correct order for the data', () => {
  let barsConfig: BarsConfig<CountryFactsDatum, string>;
  describe('if a user does not provide an explicit ordinal domain', () => {
    it('creates one bar and one ordinal axis tick per datum when data has no repeated ordinal values', () => {
      barsConfig = getHorizontalConfig(countryFactsData);
      mountHorizontalBarsComponent(barsConfig);
      cy.wait(axisTickTextWaitTime);
      cy.get(groupSelector).should('have.length', countryFactsData.length);
      cy.get(barSelector).should('have.length', countryFactsData.length);
      // D3 draws the top axis tick first, so we need to reverse the data to match the order of the axis ticks
      const reversedData = countryFactsData.slice().reverse();
      cy.get('.vic-axis-y-ordinal .tick text').each(($tick, index) => {
        expect($tick.text()).to.equal(reversedData[index].country);
      });
      cy.get('.vic-bars-label').each(($label, index) => {
        expect($label.text()).to.equal(countryFactsData[index].area.toString());
      });
    });
    it('creates one bar and one ordinal axis tick per unique ordinal value and uses the first of the repeated ordinal values when data has datums with duplicate ordinal values', () => {
      barsConfig = getHorizontalConfig([
        countryFactsData[0],
        getDefined(countryFactsData.find((x) => x.country === 'Afghanistan')),
        ...countryFactsData.slice(1),
      ]);
      mountHorizontalBarsComponent(barsConfig);
      cy.wait(axisTickTextWaitTime);
      cy.get(groupSelector).should('have.length', countryFactsData.length);
      cy.get(barSelector).should('have.length', countryFactsData.length);
      // D3 draws the top axis tick first, so we need to reverse the data to match the order of the axis ticks
      const reversedData = countryFactsData.slice().reverse();
      cy.get('.vic-axis-y-ordinal .tick text').each(($tick, index) => {
        expect($tick.text()).to.equal(reversedData[index].country);
      });
      // Below tests that it did not use the second Afghanistan value
      cy.get(labelSelector).each(($label, index) => {
        expect($label.text()).to.equal(countryFactsData[index].area.toString());
      });
    });
  });
  describe('if a user provides an explicit ordinal domain', () => {
    const ordinalDomain = ['Afghanistan', 'Albania', 'Angola'];
    beforeEach(() => {
      barsConfig = new VicBarsConfigBuilder<CountryFactsDatum, string>()
        .data(countryFactsData)
        .vertical((bars) =>
          bars
            .y((dimension) =>
              dimension.valueAccessor((d) => d.area).domainPaddingPixels(50)
            )
            .x((dimension) =>
              dimension.valueAccessor((d) => d.country).domain(ordinalDomain)
            )
        )
        .labels((labels) => labels.display(true))
        .getConfig();
    });
    it('creates one bar and one ordinal axis tick per value in the provided domain and does not create bars for data not in domain', () => {
      mountVerticalBarsComponent(barsConfig);
      cy.wait(axisTickTextWaitTime);
      cy.get(groupSelector).should('have.length', ordinalDomain.length);
      cy.get(barSelector).should('have.length', ordinalDomain.length);
      // D3 draws the top axis tick first, so we need to reverse the domain to match the order of the axis ticks
      cy.get('.vic-axis-x-ordinal .tick text').each(($tick, index) => {
        expect($tick.text()).to.equal(ordinalDomain[index]);
      });
    });
    it('sets the quantitative domain according to all quantitative values in all of the data including those datums which are not drawn in the chart because of restricted domain', () => {
      mountVerticalBarsComponent(barsConfig);
      cy.wait(axisTickTextWaitTime);
      cy.get('.vic-axis-y-quantitative .tick text').then((ticks) => {
        const lastTickValue = ticks[ticks.length - 1].innerHTML;
        // expect "above" because we are adding 20 px of padding to the domain
        expect(parseFloat(lastTickValue)).to.be.above(
          getDefined(max(countryFactsData.map((d) => d.area)))
        );
      });
    });
    it('creates one bar and one ordinal axis tick per ordinal value in the domain and uses the first of the repeated ordinal values when data has datums with duplicate ordinal values', () => {
      barsConfig = new VicBarsConfigBuilder<CountryFactsDatum, string>()
        .data([
          ...countryFactsData,
          getDefined(countryFactsData.find((x) => x.country === 'Afghanistan')),
        ])
        .vertical((bars) =>
          bars
            .y((dimension) =>
              dimension.valueAccessor((d) => d.area).domainPaddingPixels()
            )
            .x((dimension) =>
              dimension.valueAccessor((d) => d.country).domain(ordinalDomain)
            )
        )
        .labels((labels) => labels.display(true))
        .getConfig();
      mountVerticalBarsComponent(barsConfig);
      cy.wait(axisTickTextWaitTime);
      cy.get(groupSelector).should('have.length', ordinalDomain.length);
      cy.get(barSelector).should('have.length', ordinalDomain.length);
      // D3 draws the top axis tick first, so we need to reverse the data to match the order of the axis ticks
      cy.get('.vic-axis-x-ordinal .tick text').each(($tick, index) => {
        expect($tick.text()).to.equal(ordinalDomain[index]);
      });
      cy.get(labelSelector).first().should('have.text', '252072');
    });
  });
});

// Note: We do not test the functionality of the D3 scale, per policy of not testing external libs
// This means that we do not attempt to assert that the height/width is the correct height/width for the data value, not do we test the value of the ordinal dimension of the bar.
// Additionally, we test setting the quantitative domain under various conditions -- user-specified domain, user-specified includeZeroInDomain -- in the quantitative domain tests.
// ***********************************************************
// Bars are the correct size in the quantitative dimension
// ***********************************************************
[
  {
    mountFunction: mountHorizontalBarsComponent,
    orientation: 'horizontal',
    barAttr: 'width' as const,
    ordinalBarAttr: 'height' as const,
  },
  {
    mountFunction: mountVerticalBarsComponent,
    orientation: 'vertical',
    barAttr: 'height' as const,
    ordinalBarAttr: 'width' as const,
  },
].forEach(({ mountFunction, orientation, barAttr, ordinalBarAttr }) => {
  describe('bars have the expected size in the quantitative dimension', () => {
    let barsConfig: BarsConfig<CountryFactsDatum, string>;
    let testData: CountryFactsDatum[];
    beforeEach(() => {
      testData = cloneDeep(countryFactsData);
    });
    describe(`bars are ${orientation}`, () => {
      it(`a bar has a ${barAttr} of 0 if the quantitative value is 0`, () => {
        const zeroIndex = 2;
        testData[zeroIndex].area = 0;
        if (orientation === 'horizontal') {
          barsConfig = getHorizontalConfig(testData);
        } else {
          barsConfig = getVerticalConfig(testData);
        }
        mountFunction(barsConfig);
        cy.get(barSelector).each(($bar, i) => {
          const size = parseFloat(getDefined($bar.attr(barAttr)));
          if (i === zeroIndex) {
            expect(size).to.equal(0);
          } else {
            expect(size).to.be.above(0);
          }
        });
      });
      it(`a bar has a ${barAttr} of 0 if the quantitative value is non numeric`, () => {
        const nonNumericIndex = 3;
        Object.assign(testData[nonNumericIndex], { area: undefined });
        if (orientation === 'horizontal') {
          barsConfig = getHorizontalConfig(testData);
        } else {
          barsConfig = getVerticalConfig(testData);
        }
        mountFunction(barsConfig);
        cy.get(barSelector).each(($bar, i) => {
          const size = parseFloat(getDefined($bar.attr(barAttr)));
          if (i === nonNumericIndex) {
            expect(size).to.equal(0);
          } else {
            expect(size).to.be.above(0);
          }
        });
      });
      it(`has bars with the correct ${barAttr} when some values are negative`, () => {
        const negativeIndex = 1;
        testData[negativeIndex].area = testData[negativeIndex + 1].area * -1;
        if (orientation === 'horizontal') {
          barsConfig = getHorizontalConfig(testData);
        } else {
          barsConfig = getVerticalConfig(testData);
        }
        mountFunction(barsConfig);
        cy.get(barSelector).then(($bars) => {
          const sizes = getBarSizes($bars, barAttr);
          expect(sizes).to.have.lengthOf(testData.length);
          expect(sizes[negativeIndex]).to.be.closeTo(
            sizes[negativeIndex + 1],
            floatingPointTolerance
          );
        });
      });
      it('has bars that extend beyond the domain if the quantitative value is greater than the domain max - CORRECT BEHAVIOR CAUSES VISUAL ERROR', () => {
        const partialBuilder = new VicBarsConfigBuilder<
          CountryFactsDatum,
          string
        >()
          .data(testData)
          .labels((labels) => labels.display(true));
        if (orientation === 'horizontal') {
          barsConfig = partialBuilder
            .horizontal((bars) =>
              bars
                .x((dimension) =>
                  dimension
                    .valueAccessor((d) => d.area)
                    .domain([0, 700000])
                    .domainPaddingPixels()
                )
                .y((dimension) => dimension.valueAccessor((d) => d.country))
            )
            .getConfig();
        } else {
          barsConfig = partialBuilder
            .vertical((bars) =>
              bars
                .y((dimension) =>
                  dimension
                    .valueAccessor((d) => d.area)
                    .domain([0, 700000])
                    .domainPaddingPixels()
                )
                .x((dimension) => dimension.valueAccessor((d) => d.country))
            )
            .getConfig();
        }
        mountFunction(barsConfig);
        cy.get(barSelector)
          .eq(2)
          .then(($bar) => {
            const size = parseFloat(getDefined($bar.attr(barAttr)));
            const axisSelector =
              orientation === 'horizontal'
                ? '.vic-axis-x-quantitative'
                : '.vic-axis-y-quantitative';
            cy.get<SVGPathElement>(`${axisSelector} .domain`).then((domain) => {
              const domainRect = domain[0].getBBox();
              expect(size).to.be.above(domainRect[barAttr]);
            });
          });
      });
      it(`has bars with the correct ${barAttr} when values are negative and the smallest values is less than the domain min - CORRECT BEHAVIOR CAUSES VISUAL ERROR`, () => {
        const negativeIndex = 1;
        testData[negativeIndex].area = testData[negativeIndex + 1].area * -1;
        const partialBuilder = new VicBarsConfigBuilder<
          CountryFactsDatum,
          string
        >()
          .data(testData)
          .labels((labels) => labels.display(true));
        if (orientation === 'horizontal') {
          barsConfig = partialBuilder
            .horizontal((bars) =>
              bars
                .x((dimension) =>
                  dimension
                    .valueAccessor((d) => d.area)
                    .domain([0, 1000000])
                    .domainPaddingPixels()
                )
                .y((dimension) => dimension.valueAccessor((d) => d.country))
            )
            .getConfig();
        } else {
          barsConfig = partialBuilder
            .vertical((bars) =>
              bars
                .y((dimension) =>
                  dimension
                    .valueAccessor((d) => d.area)
                    .domain([0, 1000000])
                    .domainPaddingPixels()
                )
                .x((dimension) => dimension.valueAccessor((d) => d.country))
            )
            .getConfig();
        }
        mountFunction(barsConfig);
        cy.get(barSelector).then(($bars) => {
          const sizes = getBarSizes($bars, barAttr);
          expect(sizes).to.have.lengthOf(testData.length);
          expect(sizes[negativeIndex]).to.be.closeTo(
            sizes[negativeIndex + 1],
            floatingPointTolerance
          );
        });
      });
    });
  });
  describe('bars all have the same size in the ordinal dimension', () => {
    let barsConfig: BarsConfig<CountryFactsDatum, string>;
    it(`bars are ${orientation} and have the same ${ordinalBarAttr}`, () => {
      if (orientation === 'horizontal') {
        barsConfig = getHorizontalConfig(countryFactsData);
      } else {
        barsConfig = getVerticalConfig(countryFactsData);
      }
      mountFunction(barsConfig);
      cy.get(barSelector).then(($bars) => {
        const sizes = getBarSizes($bars, ordinalBarAttr);
        expect(sizes).to.have.lengthOf(countryFactsData.length);
        sizes.forEach((size) => {
          expect(size).to.equal(sizes[0]);
        });
      });
    });
  });
});

// ***********************************************************
// Bars are correctly positioned in the quantitative dimension
// ***********************************************************
describe('bars have the expected origin in the quantitative dimension', () => {
  let barsConfig: BarsConfig<CountryFactsDatum, string>;
  let testData: CountryFactsDatum[];
  beforeEach(() => {
    testData = cloneDeep(countryFactsData);
    cy.viewport(800, 600);
  });
  describe('all values are positive', () => {
    it('has bars that start at the left chart margin if bars are horizontal', () => {
      barsConfig = getHorizontalConfig(testData);
      mountHorizontalBarsComponent(barsConfig);
      cy.get(groupSelector).then(($barGroups) => {
        cy.wrap($barGroups).each(($barGroup) => {
          const origin = getXTransform($barGroup);
          const margin = horizontalMargin.left;
          expect(origin).to.equal(margin);
        });
      });
    });
    it('has bars that start at the bottom chart margin if bars are vertical', () => {
      barsConfig = getVerticalConfig(testData);
      mountVerticalBarsComponent(barsConfig);
      cy.get(groupSelector).then(($barGroups) => {
        cy.wrap($barGroups).each(($barGroup) => {
          const origin = getYTransform($barGroup);
          cy.wrap($barGroup)
            .find(barSelector)
            .then(($bar) => {
              const barHeight = parseFloat(getDefined($bar.attr('height')));
              expect(barHeight + origin).to.equal(
                chartHeight - verticalMargin.bottom
              );
            });
        });
      });
    });
  });
  describe('values are positive and negative', () => {
    let negativeBarIndex: number;
    it('has bars whose negative bars end at the start of the positive bars - bars are horizontal', () => {
      negativeBarIndex = 2;
      testData[negativeBarIndex].area = -testData[negativeBarIndex].area;
      barsConfig = getHorizontalConfig(testData);
      mountHorizontalBarsComponent(barsConfig);
      cy.get(groupSelector).then(($barGroups) => {
        cy.wrap($barGroups)
          .first()
          .then(($firstBarGroup) => {
            const positiveOrigin = getXTransform($firstBarGroup);
            cy.wrap($barGroups)
              .eq(negativeBarIndex)
              .then(($negativeBarGroup) => {
                const negativeOrigin = getXTransform($negativeBarGroup);
                cy.wrap($negativeBarGroup)
                  .find(barSelector)
                  .then(($negativeBar) => {
                    const width = parseFloat(
                      getDefined($negativeBar.attr('width'))
                    );
                    expect(negativeOrigin + width).to.equal(positiveOrigin);
                  });
              });
          });
      });
    });
    it('has bars whose negative bars end at the start of the positive bars - bars are vertical', () => {
      negativeBarIndex = 2;
      testData[negativeBarIndex].area = -testData[negativeBarIndex].area;
      barsConfig = getVerticalConfig(testData);
      mountVerticalBarsComponent(barsConfig);
      cy.get(groupSelector).then(($barGroups) => {
        cy.wrap($barGroups)
          .first()
          .then(($firstBarGroup) => {
            const positiveYTransform = getYTransform($firstBarGroup);
            cy.wrap($firstBarGroup)
              .find(barSelector)
              .then(($positiveBar) => {
                const barHeight = parseFloat(
                  getDefined($positiveBar.attr('height'))
                );
                const positiveOrigin = positiveYTransform + barHeight;
                cy.wrap($barGroups)
                  .eq(negativeBarIndex)
                  .then(($negativeBarGroup) => {
                    const negativeOrigin = getYTransform($negativeBarGroup);
                    expect(negativeOrigin).to.equal(positiveOrigin);
                  });
              });
          });
      });
    });
  });
  describe('values are all negative', () => {
    beforeEach(() => {
      // ensure that chart can reach specified width of 600px, default cy viewport is 500 x 500
      cy.viewport(800, 600);
    });
    it('aligns all bars to the far right when bars are horizontal', () => {
      testData.forEach((d) => {
        d.area = -d.area;
      });
      barsConfig = getHorizontalConfig(testData);
      mountHorizontalBarsComponent(barsConfig);
      cy.get(groupSelector).then(($barGroups) => {
        cy.wrap($barGroups).each(($barGroup) => {
          const origin = getXTransform($barGroup);
          cy.wrap($barGroup)
            .find(barSelector)
            .then(($bar) => {
              const width = parseFloat(getDefined($bar.attr('width')));
              expect(origin + width + horizontalMargin.right).to.equal(
                chartWidth
              );
            });
        });
      });
    });
    it('aligns all bars to the top when bars are vertical', () => {
      testData.forEach((d) => {
        d.area = -d.area;
      });
      barsConfig = getVerticalConfig(testData);
      mountVerticalBarsComponent(barsConfig);
      cy.get(groupSelector).then(($barGroups) => {
        cy.wrap($barGroups).each(($barGroup) => {
          const origin = getYTransform($barGroup);
          expect(origin).to.equal(verticalMargin.top);
        });
      });
    });
  });
});

// ***********************************************************
// Tests of tooltips
// ***********************************************************
describe('displays tooltips for correct data per hover position', () => {
  beforeEach(() => {
    const barsConfig = new VicBarsConfigBuilder<CountryFactsDatum, string>()
      .data(countryFactsData)
      .horizontal((bars) =>
        bars
          .x((dimension) =>
            dimension
              .valueAccessor((d) => d.area)
              .formatFunction((d) => format('.1f')(d.area))
              .domainPaddingPixels()
          )
          .y((dimension) =>
            dimension
              .valueAccessor((d) => d.country)
              .formatFunction((d) => d.country.toUpperCase())
          )
      )
      .labels((labels) => labels.display(true))
      .getConfig();
    mountHorizontalBarsComponent(barsConfig);
  });

  countryFactsData.forEach((_, i) => {
    describe(`Data point at index ${i}`, () => {
      beforeEach(() => {
        cy.get(barSelector).eq(i).realHoverAndWait();
      });
      it('is okay', () => {
        cy.get('svg').should('exist');
      });
      it('displays a tooltip', () => {
        cy.get('.vic-html-tooltip-overlay').should('exist');
      });
      it('hides the tooltip on Esc button press', () => {
        cy.get('body').focus().type('{esc}');
        cy.get('.vic-html-tooltip-overlay').should('not.exist');
      });
      it('tooltip displays correctly formatted data', () => {
        cy.get('.x-value').should(
          'have.text',
          format('.1f')(countryFactsData[i].area)
        );
        cy.get('.y-value').should(
          'have.text',
          countryFactsData[i].country.toUpperCase()
        );
      });
      it('tooltip appears at the correct position', () => {
        cy.get('.vic-html-tooltip-overlay').then(($el) => {
          const tooltipBox = $el[0].getBoundingClientRect();
          cy.get(barSelector)
            .eq(i)
            .then(($el) => {
              const barBox = $el[0].getBoundingClientRect();
              expect((tooltipBox.left + tooltipBox.right) / 2).to.be.closeTo(
                (barBox.left + barBox.right) / 2,
                5
              );
              expect(tooltipBox.bottom).to.be.closeTo(
                (barBox.top + barBox.bottom) / 2 - DEFAULT_TOOLTIP_Y_OFFSET,
                10
              );
            });
        });
      });
    });
  });
});

// ***********************************************************
// Fill of bars tested under categorical.cy.ts
// ***********************************************************

// ***********************************************************
// Bar positioning with zero baseline tests
// ***********************************************************
describe('Vertical bars - Bar positioning with user-specified domain', () => {
  it('should position bars correctly when data is all positive but domain includes negatives', () => {
    const data: CountryFactsDatum[] = countryFactsData
      .slice(0, 5)
      .map((d, i) => ({ ...d, area: 20 + i * 20 })); // Creates values: 20, 40, 60, 80, 100

    const barsConfig = new VicBarsConfigBuilder<CountryFactsDatum, string>()
      .data(data)
      .vertical((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => d.country))
          .y((y) => y.valueAccessor((d) => d.area).domain([-50, 100]))
      )
      .getConfig();

    const xOrdinalAxisConfig =
      new VicXOrdinalAxisConfigBuilder<string>().getConfig();
    const yQuantitativeAxisConfig =
      new VicYQuantitativeAxisConfigBuilder<number>()
        .ticks((ticks) => ticks.format('.0f'))
        .getConfig();

    cy.mount(TestVerticalBarsComponent, {
      componentProperties: {
        barsConfig,
        xOrdinalAxisConfig,
        yQuantitativeAxisConfig,
      },
    });

    cy.wait(axisTickTextWaitTime);

    // Verify all bars have the same bottom position (at zero)
    const barBottoms: number[] = [];
    cy.get(groupSelector).each(($barGroup) => {
      const yTransform = getYTransform($barGroup);
      cy.wrap($barGroup)
        .find(barSelector)
        .then(($bar) => {
          const barHeight = parseFloat(getDefined($bar.attr('height')));
          barBottoms.push(yTransform + barHeight);
        });
    });

    // All bars should end at the same Y position (zero baseline)
    cy.get(groupSelector).then(() => {
      const firstBottom = barBottoms[0];
      barBottoms.forEach((bottom) => {
        expect(bottom).to.be.closeTo(firstBottom, 1);
      });
    });

    // All bars should have positive height
    cy.get(groupSelector).each(($barGroup) => {
      cy.wrap($barGroup)
        .find(barSelector)
        .then(($bar) => {
          const barHeight = parseFloat(getDefined($bar.attr('height')));
          expect(barHeight).to.be.greaterThan(0);
        });
    });
  });

  it('should position bars correctly when data is all negative but domain includes positives', () => {
    const data: CountryFactsDatum[] = countryFactsData
      .slice(0, 5)
      .map((d, i) => ({ ...d, area: -100 + i * 20 })); // Creates values: -100, -80, -60, -40, -20

    const barsConfig = new VicBarsConfigBuilder<CountryFactsDatum, string>()
      .data(data)
      .vertical((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => d.country))
          .y((y) => y.valueAccessor((d) => d.area).domain([-100, 50]))
      )
      .getConfig();

    const xOrdinalAxisConfig =
      new VicXOrdinalAxisConfigBuilder<string>().getConfig();
    const yQuantitativeAxisConfig =
      new VicYQuantitativeAxisConfigBuilder<number>()
        .ticks((ticks) => ticks.format('.0f'))
        .getConfig();

    cy.mount(TestVerticalBarsComponent, {
      componentProperties: {
        barsConfig,
        xOrdinalAxisConfig,
        yQuantitativeAxisConfig,
      },
    });

    cy.wait(axisTickTextWaitTime);

    // Verify all bars have the same top position (at zero)
    const barTops: number[] = [];
    cy.get(groupSelector).each(($barGroup) => {
      const yTransform = getYTransform($barGroup);
      barTops.push(yTransform);
    });

    // All bars should start at the same Y position (zero baseline)
    cy.get(groupSelector).then(() => {
      const firstTop = barTops[0];
      barTops.forEach((top) => {
        expect(top).to.be.closeTo(firstTop, 1);
      });
    });

    // All bars should have positive height
    cy.get(groupSelector).each(($barGroup) => {
      cy.wrap($barGroup)
        .find(barSelector)
        .then(($bar) => {
          const barHeight = parseFloat(getDefined($bar.attr('height')));
          expect(barHeight).to.be.greaterThan(0);
        });
    });
  });
});

// ***********************************************************
// Horizontal bars - Bar positioning with user-specified domain
// ***********************************************************
describe('Horizontal bars - Bar positioning with user-specified domain', () => {
  it('should position bars correctly when data is all positive but domain includes negatives', () => {
    const data: CountryFactsDatum[] = countryFactsData
      .slice(0, 5)
      .map((d, i) => ({ ...d, area: 20 + i * 20 })); // Creates values: 20, 40, 60, 80, 100

    const barsConfig = new VicBarsConfigBuilder<CountryFactsDatum, string>()
      .data(data)
      .horizontal((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => d.area).domain([-50, 100]))
          .y((y) => y.valueAccessor((d) => d.country))
      )
      .getConfig();

    const xQuantitativeAxisConfig =
      new VicXQuantitativeAxisConfigBuilder<number>()
        .ticks((ticks) => ticks.format('.0f'))
        .getConfig();
    const yOrdinalAxisConfig =
      new VicYOrdinalAxisConfigBuilder<string>().getConfig();

    cy.mount(TestHorizontalBarsComponent, {
      componentProperties: {
        barsConfig,
        xQuantitativeAxisConfig,
        yOrdinalAxisConfig,
      },
    });

    cy.wait(axisTickTextWaitTime);

    // Verify all bars have the same left position (at zero)
    const barLefts: number[] = [];
    cy.get(groupSelector).each(($barGroup) => {
      const xTransform = getXTransform($barGroup);
      barLefts.push(xTransform);
    });

    // All bars should start at the same X position (zero baseline)
    cy.get(groupSelector).then(() => {
      const firstLeft = barLefts[0];
      barLefts.forEach((left) => {
        expect(left).to.be.closeTo(firstLeft, 1);
      });
    });

    // All bars should have positive width
    cy.get(groupSelector).each(($barGroup) => {
      cy.wrap($barGroup)
        .find(barSelector)
        .then(($bar) => {
          const barWidth = parseFloat(getDefined($bar.attr('width')));
          expect(barWidth).to.be.greaterThan(0);
        });
    });
  });

  it('should position bars correctly when data is all negative but domain includes positives', () => {
    const data: CountryFactsDatum[] = countryFactsData
      .slice(0, 5)
      .map((d, i) => ({ ...d, area: -100 + i * 20 })); // Creates values: -100, -80, -60, -40, -20

    const barsConfig = new VicBarsConfigBuilder<CountryFactsDatum, string>()
      .data(data)
      .horizontal((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => d.area).domain([-100, 50]))
          .y((y) => y.valueAccessor((d) => d.country))
      )
      .getConfig();

    const xQuantitativeAxisConfig =
      new VicXQuantitativeAxisConfigBuilder<number>()
        .ticks((ticks) => ticks.format('.0f'))
        .getConfig();
    const yOrdinalAxisConfig =
      new VicYOrdinalAxisConfigBuilder<string>().getConfig();

    cy.mount(TestHorizontalBarsComponent, {
      componentProperties: {
        barsConfig,
        xQuantitativeAxisConfig,
        yOrdinalAxisConfig,
      },
    });

    cy.wait(axisTickTextWaitTime);

    // Verify all bars have the same right position (at zero)
    const barRights: number[] = [];
    cy.get(groupSelector).each(($barGroup) => {
      const xTransform = getXTransform($barGroup);
      cy.wrap($barGroup)
        .find(barSelector)
        .then(($bar) => {
          const barWidth = parseFloat(getDefined($bar.attr('width')));
          barRights.push(xTransform + barWidth);
        });
    });

    // All bars should end at the same X position (zero baseline)
    cy.get(groupSelector).then(() => {
      const firstRight = barRights[0];
      barRights.forEach((right) => {
        expect(right).to.be.closeTo(firstRight, 1);
      });
    });

    // All bars should have positive width
    cy.get(groupSelector).each(($barGroup) => {
      cy.wrap($barGroup)
        .find(barSelector)
        .then(($bar) => {
          const barWidth = parseFloat(getDefined($bar.attr('width')));
          expect(barWidth).to.be.greaterThan(0);
        });
    });
  });
});
