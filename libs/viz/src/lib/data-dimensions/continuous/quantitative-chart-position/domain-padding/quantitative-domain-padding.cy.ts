import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  DestroyRef,
  inject,
  Input,
  ViewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  BarsComponent,
  BarsConfig,
  ChartConfig,
  QuantitativeChartPositionDimensionBuilder,
  VicBarsConfigBuilder,
  VicBarsModule,
  VicChartConfigBuilder,
  VicChartModule,
  VicXQuantitativeAxisConfig,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
} from 'vizmarks';
import { beforeEach, cy, describe, expect, it } from 'local-cypress';
import { BehaviorSubject } from 'rxjs';
import { waitForAxisTicks } from '../../../../testing/wait-for-axis-ticks';
import { expectDomain } from './domain-test-utility';

type Datum = { state: string; value: number };
@Component({
  selector: 'vic-test-bars-quantitative-domain-padding',
  template: `
    @for (item of domain$ | async; track item) {
      <p class="domain-value">{{ item }}</p>
    }
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        <svg:g
          vic-x-quantitative-axis
          [config]="xQuantitativeAxisConfig"
        ></svg:g>
        <svg:g vic-primary-marks-bars [config]="barsConfig"></svg:g>
      </ng-container>
    </vic-xy-chart>
  `,
  styles: [],
  imports: [VicChartModule, VicBarsModule, VicXyAxisModule, CommonModule],
})
class TestXQuantitativeDomainComponent implements AfterViewInit {
  @Input() barsConfig: BarsConfig<Datum, string>;
  @Input() xQuantitativeAxisConfig: VicXQuantitativeAxisConfig<number>;
  @ViewChild(BarsComponent) barsComponent: BarsComponent<Datum, string>;
  domain = new BehaviorSubject<[number | undefined, number | undefined]>([
    undefined,
    undefined,
  ]);
  domain$ = this.domain.asObservable();
  chartConfig: ChartConfig = new VicChartConfigBuilder()
    .maxHeight(800)
    .margin({ top: 20, right: 20, bottom: 20, left: 20 })
    .scalingStrategy('responsive-width')
    .getConfig();

  private destroyRef = inject(DestroyRef);

  /** Shows the domain of the x scale after each draw of the bars. */
  ngAfterViewInit(): void {
    this.barsComponent.bars$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const [min, max] = this.barsComponent.scales.x.domain();
        this.domain.next([Number(min), Number(max)]);
      });
  }
}

/**
 * Yields the domain that the test component shows. Fails if the component shows no domain.
 *
 * Returns the Cypress chain, so that an assertion in a `then` on it can fail the test.
 */
function getDomainValues(): Cypress.Chainable<[number, number]> {
  return cy
    .get('.domain-value')
    .should((els) => {
      expect(els, 'domain values').to.have.length(2);
      expect(els[0].textContent, 'domain min').not.to.equal('');
      expect(els[1].textContent, 'domain max').not.to.equal('');
    })
    .then((els): [number, number] => [
      Number(els[0].textContent),
      Number(els[1].textContent),
    ]);
}

/** Yields the box of the domain line of the x axis, as a Cypress chain. */
function getD3DomainRect(): Cypress.Chainable<DOMRect> {
  return cy
    .get('.vic-axis-x-quantitative .domain')
    .then((domain) => (domain[0] as unknown as SVGPathElement).getBBox());
}

function distanceBetweenBarAndDomainMaxIs(
  barIndex: number,
  numPixels: number
): void {
  getBarWidthByIndex(barIndex).then((barWidth) => {
    getD3DomainRect().then((domainRect) => {
      const domainRightEdge = domainRect.width;
      expect(+barWidth + numPixels).to.be.closeTo(domainRightEdge, 1);
    });
  });
}

function getBarWidthByIndex(index: number): Cypress.Chainable {
  return cy.get('.vic-bars-bar').eq(index).invoke('attr', 'width');
}

/** Builds horizontal bars, and lets a test set the options of the quantitative dimension. */
function getBarsConfig(
  data: Datum[],
  setOptions: (
    x: QuantitativeChartPositionDimensionBuilder<Datum>
  ) => void = () => undefined
): BarsConfig<Datum, string> {
  return new VicBarsConfigBuilder<Datum, string>()
    .data(data)
    .horizontal((bars) =>
      bars
        .x((x) => {
          x.valueAccessor((d) => d.value);
          setOptions(x);
        })
        .y((y) => y.valueAccessor((d) => d.state))
    )
    .labels((labels) => labels.display(true))
    .getConfig();
}

/** Returns a copy of the data with new values for the given states. */
function withValues(data: Datum[], values: Record<string, number>): Datum[] {
  return data.map((d) => ({ ...d, value: values[d.state] ?? d.value }));
}

describe('it correctly sets quantitative domain - all values are positive, 0 is explicitly included in domain', () => {
  const data: Datum[] = [
    { state: 'Alabama', value: 1.1 },
    { state: 'Alaska', value: 2.2 },
    { state: 'Arizona', value: 30.3 },
  ];
  let barsConfig: BarsConfig<Datum, string>;
  let axisConfig: VicXQuantitativeAxisConfig<number>;
  beforeEach(() => {
    barsConfig = getBarsConfig(data);
    axisConfig = new VicXQuantitativeAxisConfigBuilder<number>()
      .ticks((ticks) => ticks.format('.0f'))
      .getConfig();
  });
  describe('X domain is the default: 0, max value', () => {
    beforeEach(() => {
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of 0 and a domain[1] of maxValue', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(0).maxToBe(30.3).validate()
      );
    });
  });
  describe('roundUp domain padding - 1 sig digit', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToSigFig(() => 1)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of 0 and a domain[1] maxValue whose first significant digit is rounded up by one', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(0).maxToBe(40).validate()
      );
    });
  });
  describe('roundUp domain padding - 2 sig digits', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToSigFig(() => 2)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of 0 and a domain[1] of maxValue whose second significant digit is rounded up by one', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(0).maxToBe(31).validate()
      );
    });
  });
  describe('roundUpToInterval domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToInterval(() => 5)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of 0 and a domain[1] of maxValue rounded up to the nearest 10', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(0).maxToBe(35).validate()
      );
    });
  });
  describe('percent over domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(withValues(data, { Arizona: 20 }), (x) =>
        x.domainPaddingPercentOver(0.05)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of 0 and  a domain[1] of maxValue * (1 + percent over)', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(0).maxToBe(21).validate()
      );
    });
  });
  describe('pixel domain padding', () => {
    const numPixels = 50;
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) => x.domainPaddingPixels(numPixels));
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has the correct padding', () => {
      distanceBetweenBarAndDomainMaxIs(2, numPixels);
    });
  });
});

describe('it correctly sets quantitative domain - all values are positive, 0 is NOT in domain', () => {
  const data: Datum[] = [
    { state: 'Alabama', value: 1.1 },
    { state: 'Alaska', value: 2.2 },
    { state: 'Arizona', value: 30.3 },
  ];
  let barsConfig: BarsConfig<Datum, string>;
  let axisConfig: VicXQuantitativeAxisConfig<number>;
  beforeEach(() => {
    barsConfig = getBarsConfig(data, (x) => x.includeZeroInDomain(false));
    axisConfig = new VicXQuantitativeAxisConfigBuilder<number>()
      .ticks((ticks) => ticks.format('.0f'))
      .getConfig();
  });
  describe('X domain is default/not padded', () => {
    beforeEach(() => {
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue and a a domain[1] of maxValue', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(1.1).maxToBe(30.3).validate()
      );
    });
  });
  describe('roundUp domain padding - 1 sig digit', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.includeZeroInDomain(false).domainPaddingRoundUpToSigFig(() => 1)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of 0 and a domain[1] maxValue whose first significant digit is rounded up by one', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(1.1).maxToBe(40).validate()
      );
    });
  });
  describe('roundUp domain padding - 2 sig digits', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.includeZeroInDomain(false).domainPaddingRoundUpToSigFig(() => 2)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue and a domain of minValue, maxValue whose second significant digit is rounded up by one', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(1.1).maxToBe(31).validate()
      );
    });
  });
  describe('roundUpToInterval domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.includeZeroInDomain(false).domainPaddingRoundUpToInterval(() => 5)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue and a domain[1] of maxValue rounded up to the nearest 10', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(1.1).maxToBe(35).validate()
      );
    });
  });
  describe('percent over domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(withValues(data, { Arizona: 20 }), (x) =>
        x.includeZeroInDomain(false).domainPaddingPercentOver(0.05)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue and a domain[1] of maxValue * (1 + percent over)', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(1.1).maxToBe(21).validate()
      );
    });
  });
  describe('pixel domain padding', () => {
    const numPixels = 50;
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.includeZeroInDomain(false).domainPaddingPixels(numPixels)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has the correct padding', () => {
      distanceBetweenBarAndDomainMaxIs(2, numPixels);
    });
  });
});

describe('it correctly sets quantitative domain - all values are negative, 0 is explicitly included in domain', () => {
  const data: Datum[] = [
    { state: 'Alabama', value: -1.1 },
    { state: 'Alaska', value: -2.2 },
    { state: 'Arizona', value: -30.3 },
  ];
  let barsConfig: BarsConfig<Datum, string>;
  let axisConfig: VicXQuantitativeAxisConfig<number>;
  beforeEach(() => {
    barsConfig = getBarsConfig(data);
    axisConfig = new VicXQuantitativeAxisConfigBuilder<number>()
      .ticks((ticks) => ticks.format('.0f'))
      .getConfig();
  });
  describe('X domain is the default: min value, 0', () => {
    beforeEach(() => {
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue and a a domain[1] of 0', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-30.3).maxToBe(0).validate()
      );
    });
  });
  describe('X domain turns off including 0', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) => x.includeZeroInDomain(false));
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue and a domain[1] of maxValue', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-30.3).maxToBe(-1.1).validate()
      );
    });
  });
  describe('roundUp domain padding - 1 sig digit', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToSigFig(() => 1)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] minValue whose first significant digit is rounded out by one and a a domain[1] of 0', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-40).maxToBe(0).validate()
      );
    });
  });
  describe('roundUp domain padding - 2 sig digits', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToSigFig(() => 2)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain of minValue whose second significant digit is rounded out by one and a domain[1] of 0', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-31).maxToBe(0).validate()
      );
    });
  });
  describe('roundUpToInterval domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToInterval(() => 5)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain of minValue rounded out to the nearest 5 and a domain[1] of 0', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-35).maxToBe(0).validate()
      );
    });
  });
  describe('percent over domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(withValues(data, { Arizona: -20 }), (x) =>
        x.domainPaddingPercentOver(0.05)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue * (1 + percent over) and a domain[1] of 0', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-21).maxToBe(0).validate()
      );
    });
  });
  describe('pixel domain padding', () => {
    const numPixels = 40;
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) => x.domainPaddingPixels(numPixels));
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has the correct padding', () => {
      distanceBetweenBarAndDomainMaxIs(2, numPixels);
    });
  });
});

describe('it correctly sets quantitative domain - all values are negative, 0 is NOT in domain', () => {
  const data: Datum[] = [
    { state: 'Alabama', value: -1.1 },
    { state: 'Alaska', value: -2.2 },
    { state: 'Arizona', value: -30.3 },
  ];
  let barsConfig: BarsConfig<Datum, string>;
  let axisConfig: VicXQuantitativeAxisConfig<number>;
  beforeEach(() => {
    barsConfig = getBarsConfig(data, (x) => x.includeZeroInDomain(false));
    axisConfig = new VicXQuantitativeAxisConfigBuilder<number>()
      .ticks((ticks) => ticks.format('.0f'))
      .getConfig();
  });
  describe('X domain turns off including 0', () => {
    beforeEach(() => {
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue and a domain[1] of maxValue', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-30.3).maxToBe(-1.1).validate()
      );
    });
  });
  describe('roundUp domain padding - 1 sig digit', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.includeZeroInDomain(false).domainPaddingRoundUpToSigFig(() => 1)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue whose first significant digit is rounded out by one sig digit and a domain[1] of maxValue', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-40).maxToBe(-1.1).validate()
      );
    });
  });
  describe('roundUp domain padding - 2 sig digits', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.includeZeroInDomain(false).domainPaddingRoundUpToSigFig(() => 2)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue whose second significant digit is rounded up by one and a domain[1] of maxValue', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-31).maxToBe(-1.1).validate()
      );
    });
  });
  describe('roundUpToInterval domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.includeZeroInDomain(false).domainPaddingRoundUpToInterval(() => 5)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain of minValue rounded out to the nearest 5 and a domain[1] maxValue', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-35).maxToBe(-1.1).validate()
      );
    });
  });
  describe('percent over domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(withValues(data, { Arizona: -20 }), (x) =>
        x.includeZeroInDomain(false).domainPaddingPercentOver(0.05)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue * (1 + percent over) and a domain[1] of maxValue', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-21).maxToBe(-1.1).validate()
      );
    });
  });
  describe('pixel domain padding', () => {
    const numPixels = 40;
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.includeZeroInDomain(false).domainPaddingPixels(numPixels)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has the correct padding', () => {
      distanceBetweenBarAndDomainMaxIs(2, numPixels);
    });
  });
});

describe('it correctly sets quantitative domain - values are positive and negative', () => {
  const data: Datum[] = [
    { state: 'Alabama', value: 1.1 },
    { state: 'Alaska', value: 2.2 },
    { state: 'Arizona', value: 30.3 },
    { state: 'Arkansas', value: -2.2 },
    { state: 'California', value: -60.6 },
  ];
  let barsConfig: BarsConfig<Datum, string>;
  let axisConfig: VicXQuantitativeAxisConfig<number>;
  beforeEach(() => {
    barsConfig = getBarsConfig(data);
    axisConfig = new VicXQuantitativeAxisConfigBuilder<number>()
      .ticks((ticks) => ticks.format('.0f'))
      .getConfig();
  });
  describe('X domain is the default: min value, 0', () => {
    beforeEach(() => {
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue and a domain[1] maxValue', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-60.6).maxToBe(30.3).validate()
      );
    });
  });
  describe('X domain turns off including 0', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) => x.includeZeroInDomain(false));
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue and a domain[1] of maxValue', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-60.6).maxToBe(30.3).validate()
      );
    });
  });
  describe('roundUp domain padding - 1 sig digit', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToSigFig(() => 1)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue whose first significant digit is rounded out by one and a domain[1] of maxValue whose first significant digit is rounded out by one', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-70).maxToBe(40).validate()
      );
    });
  });
  describe('roundUp domain padding - 2 sig digits', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToSigFig(() => 2)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] whose minValue whose second significant digit is rounded out by one and a domain[1] whose maxValue whose second significant digit is rounded out by one', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-61).maxToBe(31).validate()
      );
    });
  });
  describe('roundUpToInterval domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToInterval(() => 5)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue rounded out to the nearest 5 and a domain[1] of maxValue rounded out to the nearest 5', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-65).maxToBe(35).validate()
      );
    });
  });
  describe('percent over domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(
        withValues(data, { Arizona: 20, California: -60 }),
        (x) => x.domainPaddingPercentOver(0.05)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of minValue * (1 + percent over) and a domain[1] of maxValue * (1 + percent over)', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(-63).maxToBe(21).validate()
      );
    });
  });
  describe('pixel domain padding', () => {
    const numPixels = 60;
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) => x.domainPaddingPixels(numPixels));
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has the correct padding', () => {
      getBarWidthByIndex(2).then((positiveBarWidth) => {
        getBarWidthByIndex(4).then((negativeBarWidth) => {
          getD3DomainRect().then((domainRect) => {
            expect(
              +positiveBarWidth + +negativeBarWidth + 2 * numPixels
            ).to.be.closeTo(domainRect.width, 1);
          });
        });
      });
    });
  });
});

describe('it correctly sets quantitative domain - all values are positive and less than one, 0 is explicitly included in domain', () => {
  const data: Datum[] = [
    { state: 'Alabama', value: 0.01 },
    { state: 'Alaska', value: 0.22 },
    { state: 'Arizona', value: 0.303 },
  ];
  let barsConfig: BarsConfig<Datum, string>;
  let axisConfig: VicXQuantitativeAxisConfig<number>;
  beforeEach(() => {
    barsConfig = getBarsConfig(data);
    axisConfig = new VicXQuantitativeAxisConfigBuilder<number>()
      .ticks((ticks) => ticks.format('.0f'))
      .getConfig();
  });
  describe('X domain is the default: 0, max value', () => {
    beforeEach(() => {
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of 0 and a domain[1] of maxValue', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(0).maxToBe(0.303).validate()
      );
    });
  });
  describe('roundUp domain padding - 1 sig digit', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToSigFig(() => 1)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of 0 and a domain[1] maxValue whose first significant digit is rounded up by one', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(0).maxToBe(0.4).validate()
      );
    });
  });
  describe('roundUp domain padding - 2 sig digits', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToSigFig(() => 2)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of 0 and a domain[1] of maxValue whose second significant digit is rounded up by one', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(0).maxToBe(0.31).validate()
      );
    });
  });
  describe('roundUpToInterval domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) =>
        x.domainPaddingRoundUpToInterval(() => 0.2)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of 0 and a domain[1] of maxValue rounded up to the nearest 0.2', () => {
      getDomainValues().then((values) =>
        expectDomain(values).minToBe(0).maxToBe(0.4).validate()
      );
    });
  });
  describe('percent over domain padding', () => {
    beforeEach(() => {
      barsConfig = getBarsConfig(withValues(data, { Arizona: 0.4 }), (x) =>
        x.domainPaddingPercentOver(0.05)
      );
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has a domain[0] of 0 and a domain[1] of maxValue * (1 + percent over)', () => {
      getDomainValues().then((values) =>
        expectDomain(values)
          .minToBe(0)
          .maxToBe(0.42, { assert: 'isCloseTo' })
          .validate()
      );
    });
  });
  describe('pixel domain padding', () => {
    const numPixels = 30;
    beforeEach(() => {
      barsConfig = getBarsConfig(data, (x) => x.domainPaddingPixels(numPixels));
      cy.mount(TestXQuantitativeDomainComponent, {
        componentProperties: {
          barsConfig: barsConfig,
          xQuantitativeAxisConfig: axisConfig,
        },
      });
      waitForAxisTicks();
    });
    it('has the correct padding', () => {
      distanceBetweenBarAndDomainMaxIs(2, numPixels);
    });
  });
});
