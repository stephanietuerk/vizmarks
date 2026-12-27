import { Component, Input } from '@angular/core';
import { ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  BarsConfig,
  ChartConfig,
  DataValue,
  GroupedBarsConfig,
  LinePointRecord,
  LinesConfig,
  RulesConfig,
  VicBarsConfigBuilder,
  VicBarsModule,
  VicChartConfigBuilder,
  VicChartModule,
  VicGroupedBarsConfigBuilder,
  VicGroupedBarsModule,
  VicLinesConfigBuilder,
  VicLinesModule,
  VicRulesConfigBuilder,
  VicRulesModule,
  XyChartComponent,
  XyChartScalesService,
} from 'vizmarks';
import 'cypress-real-events';
import { cy, describe, expect, it } from 'local-cypress';

interface FieldDatum {
  readonly year: number;
  readonly value: number;
  readonly category: string;
  readonly field: string;
}

const fields = ['p', 'q', 'r'];

// Each field has a different extent, so a domain per chart would differ from the shared one.
const data: FieldDatum[] = fields.flatMap((field, f) =>
  ['a', 'b'].flatMap((category, c) =>
    [2020, 2021, 2022].map((year, y) => ({
      year: year + f,
      value: (f + 1) * 10 + c * 3 + y,
      category,
      field,
    }))
  )
);

const chartConfig: ChartConfig = new VicChartConfigBuilder()
  .maxHeight(200)
  .maxWidth(300)
  .margin({ top: 10, right: 10, bottom: 10, left: 10 })
  .transitionDuration(0)
  .scalingStrategy('fixed')
  .build();

const lineSelector = '.vic-lines-line';
const markerSelector = '.vic-lines-marker';
const barSelector = '.vic-bars-bar';

function getLinesConfig(): LinesConfig<FieldDatum> {
  return new VicLinesConfigBuilder<FieldDatum>()
    .data(data)
    .datumClass((d) => `field-${d.field}`)
    .xQuantitative((x) =>
      x.valueAccessor((d) => d.year).includeZeroInDomain(false)
    )
    .y((y) => y.valueAccessor((d) => d.value).includeZeroInDomain(false))
    .stroke((stroke) =>
      stroke.color((color) => color.valueAccessor((d) => d.category))
    )
    .pointMarkers()
    .pointerDetectionRadius(20)
    .multiples((m) => m.valueAccessor((d) => d.field))
    .build();
}

function getBarsConfig(): BarsConfig<FieldDatum, string> {
  return new VicBarsConfigBuilder<FieldDatum, string>()
    .data(data)
    .vertical((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => `${d.year}`))
        .y((y) => y.valueAccessor((d) => d.value))
    )
    .datumClass((d) => `field-${d.field}`)
    .multiples((m) => m.valueAccessor((d) => d.field))
    .build();
}

function getGroupedBarsConfig(): GroupedBarsConfig<FieldDatum, string> {
  return new VicGroupedBarsConfigBuilder<FieldDatum, string>()
    .data(data)
    .vertical((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => `${d.year}`))
        .y((y) => y.valueAccessor((d) => d.value))
    )
    .color((color) => color.valueAccessor((d) => d.category))
    .datumClass((d) => `field-${d.field}`)
    .multiples((m) => m.valueAccessor((d) => d.field))
    .build();
}

/** The x and y domains of the scales of every chart, in DOM order. */
function getChartDomains(
  fixture: ComponentFixture<unknown>
): { x: unknown[]; y: unknown[] }[] {
  return fixture.debugElement
    .queryAll(By.directive(XyChartComponent))
    .map((chart) => {
      const scales = chart.injector.get(XyChartScalesService).scales();
      return {
        x: scales?.x.domain() ?? [],
        y: scales?.y.domain() ?? [],
      };
    });
}

// ***********************************************************
// A set of charts on one config
// ***********************************************************
@Component({
  selector: 'app-test-lines-multiples',
  template: `
    @for (field of fields; track field) {
      <vic-xy-chart [config]="chartConfig" [multiple]="field">
        <ng-container svg-elements>
          <svg:g
            vic-primary-marks-lines
            [config]="linesConfig"
            (hoveredMarkChange)="hovered = $event"
          ></svg:g>
          @if (rulesConfig) {
            <svg:g vic-rules [config]="rulesConfig"></svg:g>
          }
        </ng-container>
      </vic-xy-chart>
    }
  `,
  imports: [VicChartModule, VicLinesModule, VicRulesModule],
})
class TestLinesMultiplesComponent {
  @Input() linesConfig: LinesConfig<FieldDatum>;
  @Input() rulesConfig: RulesConfig<number>;
  @Input() fields: DataValue[] = fields;
  chartConfig = chartConfig;
  hovered: LinePointRecord<FieldDatum> | null = null;
}

@Component({
  selector: 'app-test-bars-multiples',
  template: `
    @for (field of fields; track field) {
      <vic-xy-chart [config]="chartConfig" [multiple]="field">
        <ng-container svg-elements>
          <svg:g vic-primary-marks-bars [config]="barsConfig"></svg:g>
        </ng-container>
      </vic-xy-chart>
    }
  `,
  imports: [VicChartModule, VicBarsModule],
})
class TestBarsMultiplesComponent {
  @Input() barsConfig: BarsConfig<FieldDatum, string>;
  fields = fields;
  chartConfig = chartConfig;
}

describe('a set of lines charts on one config', () => {
  it('draws only the datums of each chart, and every chart has the same x and y domains', () => {
    const linesConfig = getLinesConfig();
    cy.mount(TestLinesMultiplesComponent, {
      componentProperties: { linesConfig },
    }).then(({ fixture }) => {
      cy.get('vic-xy-chart').should('have.length', 3);
      fields.forEach((field, i) => {
        cy.get('vic-xy-chart')
          .eq(i)
          .find(lineSelector)
          .should('have.length', 2)
          .each(($line) => {
            expect($line.hasClass(`field-${field}`)).to.equal(true);
          });
        cy.get('vic-xy-chart')
          .eq(i)
          .find(markerSelector)
          .should('have.length', 6);
      });
      cy.get(lineSelector)
        .should('have.length', 6)
        .then(() => {
          const domains = getChartDomains(fixture);
          expect(domains).to.have.length(3);
          domains.forEach((domain) => {
            expect(domain.x).to.deep.equal([...linesConfig.x.domain]);
            expect(domain.y).to.deep.equal([...linesConfig.y.domain]);
          });
          expect(linesConfig.x.domain).to.deep.equal([2020, 2024]);
        });
    });
  });

  // A secondary marks component: a chart has one primary marks component.
  it('draws a second marks component with no multiples dimension in every chart', () => {
    const rulesConfig = new VicRulesConfigBuilder<number>()
      .orientation('horizontal')
      .data([25])
      .color('gray')
      .build();
    cy.mount(TestLinesMultiplesComponent, {
      componentProperties: { linesConfig: getLinesConfig(), rulesConfig },
    });
    fields.forEach((field, i) => {
      cy.get('vic-xy-chart')
        .eq(i)
        .find('.vic-rules-rule')
        .should('have.length', 1);
      cy.get('vic-xy-chart')
        .eq(i)
        .find(`${lineSelector}.field-${field}`)
        .should('have.length', 2);
    });
  });

  it('gives the datum of the hovered chart', () => {
    cy.viewport(1200, 400);
    cy.mount(TestLinesMultiplesComponent, {
      componentProperties: { linesConfig: getLinesConfig() },
    }).then(({ fixture }) => {
      cy.get('vic-xy-chart')
        .eq(1)
        .find(markerSelector)
        .eq(0)
        .realHoverAndWait();
      cy.then(() => {
        const { hovered } = fixture.componentInstance;
        expect(hovered?.datum.field).to.equal('q');
        expect(data[hovered?.index ?? -1].field).to.equal('q');
      });
    });
  });
});

describe('a set of bars charts on one config', () => {
  it('draws only the datums of each chart, and every chart has the same x and y domains', () => {
    const barsConfig = getBarsConfig();
    cy.mount(TestBarsMultiplesComponent, {
      componentProperties: { barsConfig },
    }).then(({ fixture }) => {
      fields.forEach((field, i) => {
        cy.get('vic-xy-chart')
          .eq(i)
          .find(`.vic-bars-group`)
          .should('have.length', 3)
          .each(($group) => {
            expect($group.hasClass(`field-${field}`)).to.equal(true);
          });
      });
      cy.get(barSelector)
        .should('have.length', 9)
        .then(() => {
          const domains = getChartDomains(fixture);
          expect(domains).to.have.length(3);
          domains.forEach((domain) => {
            expect(domain.x).to.deep.equal([...barsConfig.ordinal.domain]);
            expect(domain.y).to.deep.equal([...barsConfig.quantitative.domain]);
          });
          expect(barsConfig.ordinal.domain).to.have.length(5);
        });
    });
  });
});

@Component({
  selector: 'app-test-grouped-bars-multiples',
  template: `
    @for (field of fields; track field) {
      <vic-xy-chart [config]="chartConfig" [multiple]="field">
        <ng-container svg-elements>
          <svg:g vic-primary-grouped-bars [config]="groupedBarsConfig"></svg:g>
        </ng-container>
      </vic-xy-chart>
    }
  `,
  imports: [VicChartModule, VicGroupedBarsModule],
})
class TestGroupedBarsMultiplesComponent {
  @Input() groupedBarsConfig: GroupedBarsConfig<FieldDatum, string>;
  fields = fields;
  chartConfig = chartConfig;
}

describe('a bars config with no multiples dimension in charts that have a multiple', () => {
  it('draws all of its data in every chart, and logs no error', () => {
    cy.window().then((win) => {
      cy.spy(win.console, 'error').as('consoleError');
      cy.spy(win.console, 'warn').as('consoleWarn');
    });
    const barsConfig = new VicBarsConfigBuilder<FieldDatum, string>()
      .data(data)
      .vertical((bars) =>
        bars
          .x((x) => x.valueAccessor((d) => `${d.year}`))
          .y((y) => y.valueAccessor((d) => d.value))
      )
      .build();
    cy.mount(TestBarsMultiplesComponent, {
      componentProperties: { barsConfig },
    });
    fields.forEach((_, i) => {
      cy.get('vic-xy-chart').eq(i).find(barSelector).should('have.length', 5);
    });
    cy.get('@consoleError').should('not.have.been.called');
    cy.get('@consoleWarn').should('not.have.been.called');
  });
});

describe('a set of grouped bars charts on one config', () => {
  it('draws only the datums of each chart, and every chart has the same x and y domains', () => {
    const groupedBarsConfig = getGroupedBarsConfig();
    cy.mount(TestGroupedBarsMultiplesComponent, {
      componentProperties: { groupedBarsConfig },
    }).then(({ fixture }) => {
      fields.forEach((field, i) => {
        cy.get('vic-xy-chart')
          .eq(i)
          .find('.vic-grouped-bars-group')
          .should('have.length', 6)
          .each(($group) => {
            expect($group.hasClass(`field-${field}`)).to.equal(true);
          });
      });
      cy.get('.vic-grouped-bars-bar')
        .should('have.length', 18)
        .then(() => {
          const domains = getChartDomains(fixture);
          expect(domains).to.have.length(3);
          domains.forEach((domain) => {
            expect(domain.x).to.deep.equal([
              ...groupedBarsConfig.ordinal.domain,
            ]);
            expect(domain.y).to.deep.equal([
              ...groupedBarsConfig.quantitative.domain,
            ]);
          });
          expect(groupedBarsConfig.ordinal.domain).to.have.length(5);
        });
    });
  });
});

// ***********************************************************
// One chart whose value changes
// ***********************************************************
@Component({
  selector: 'app-test-lines-multiple',
  template: `
    <vic-xy-chart [config]="chartConfig" [multiple]="multiple">
      <ng-container svg-elements>
        <svg:g vic-primary-marks-lines [config]="linesConfig"></svg:g>
      </ng-container>
    </vic-xy-chart>
  `,
  imports: [VicChartModule, VicLinesModule],
})
class TestLinesMultipleComponent {
  @Input() linesConfig: LinesConfig<FieldDatum>;
  @Input() multiple: DataValue | undefined;
  chartConfig = chartConfig;
}

describe('a chart whose multiple changes', () => {
  it('draws the datums of its new value', () => {
    cy.mount(TestLinesMultipleComponent, {
      componentProperties: { linesConfig: getLinesConfig(), multiple: 'p' },
    }).then(({ fixture }) => {
      cy.get(`${lineSelector}.field-p`).should('have.length', 2);
      cy.then(() => {
        fixture.componentRef.setInput('multiple', 'r');
        fixture.detectChanges();
      });
      cy.get(`${lineSelector}.field-p`).should('have.length', 0);
      cy.get(`${lineSelector}.field-r`).should('have.length', 2);
    });
  });
});

describe('development-mode messages', () => {
  it('logs an error and draws nothing for a config with a multiples dimension in a chart with no multiple', () => {
    cy.window().then((win) => {
      cy.spy(win.console, 'error').as('consoleError');
    });
    cy.mount(TestLinesMultipleComponent, {
      componentProperties: {
        linesConfig: getLinesConfig(),
        multiple: undefined,
      },
    });
    cy.get('@consoleError').should(
      'have.been.calledWithMatch',
      /has a `multiples` dimension, but its chart has no `\[multiple\]`/
    );
    cy.get(lineSelector).should('have.length', 0);
  });

  it('warns and draws nothing for a multiple that is not in the domain', () => {
    cy.window().then((win) => {
      cy.spy(win.console, 'warn').as('consoleWarn');
    });
    cy.mount(TestLinesMultipleComponent, {
      componentProperties: { linesConfig: getLinesConfig(), multiple: 'z' },
    });
    cy.get('@consoleWarn').should(
      'have.been.calledWithMatch',
      /`\[multiple\]` value, z, is not in the domain/
    );
    cy.get(lineSelector).should('have.length', 0);
  });
});
