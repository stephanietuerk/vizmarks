import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BarRecord } from '../bars/bar-record';
import { BarsComponent } from '../bars/bars.component';
import { VicBarsModule } from '../bars/bars.module';
import { VicBarsConfigBuilder } from '../bars/config/bars-builder';
import { BarsConfig } from '../bars/config/bars-config';
import { VicChartModule } from '../charts/chart.module';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { XyChartComponent } from '../charts/xy-chart/xy-chart.component';
import { getDefined } from '../testing/get-defined';
import { VicHtmlTooltipConfigBuilder } from '../tooltips/html-tooltip/config/html-tooltip-builder';
import { HtmlTooltipConfig } from '../tooltips/html-tooltip/config/html-tooltip-config';
import { VicHtmlTooltipModule } from '../tooltips/html-tooltip/html-tooltip.module';
import { ChartInteractionService } from './chart-interaction.service';
import { ActiveMarkTemplateDirective } from './active-mark-template.directive';

interface Row {
  state: string;
  value: number;
}

const rows: Row[] = [
  { state: 'AL', value: 10 },
  { state: 'AK', value: 5 },
];

const rowAZ: Row = { state: 'AZ', value: 8 };

function getBarsConfig(data = rows): BarsConfig<Row, string> {
  return new VicBarsConfigBuilder<Row, string>()
    .data(data)
    .vertical((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => d.state))
        .y((y) => y.valueAccessor((d) => d.value))
    )
    .getConfig();
}

@Component({
  selector: 'vic-test-active-mark-template',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (bars(); as config) {
          <svg:g vic-primary-marks-bars [config]="config" />
        }
        @if (otherBars(); as config) {
          <svg:g class="other" vic-primary-marks-bars [config]="config" />
        }
        <ng-template [vicActiveMark]="bars()" let-bar>
          <svg:line
            class="rule"
            [attr.data-state]="bar.datum.state"
            [attr.x1]="bar.anchor.x"
            [attr.x2]="bar.anchor.x"
            y1="0"
            y2="400"
          />
        </ng-template>
      </ng-container>
      @if (tooltipOptions(); as options) {
        <ng-template
          [vicHtmlTooltip]="bars()"
          [vicHtmlTooltipOptions]="options"
          let-bar
        >
          {{ bar.datum.state }}
        </ng-template>
      }
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActiveMarkTemplateDirective,
    VicBarsModule,
    VicChartModule,
    VicHtmlTooltipModule,
  ],
})
class RuleComponent {
  readonly bars = signal<BarsConfig<Row, string> | null>(null);
  readonly otherBars = signal<BarsConfig<Row, string> | null>(null);
  readonly tooltipOptions = signal<HtmlTooltipConfig<
    BarRecord<Row, string>
  > | null>(null);
  readonly chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .transitionDuration(0)
    .getConfig();
}

describe('ng-template[vicActiveMark]', () => {
  let fixture: ComponentFixture<RuleComponent>;
  let service: ChartInteractionService;

  const getBars = (): SVGRectElement[] => [
    ...fixture.nativeElement.querySelectorAll('[class$="-bar"]'),
  ];
  const getRule = (): SVGLineElement | null =>
    fixture.nativeElement.querySelector('.rule');

  async function moveTo(element: Element): Promise<void> {
    element.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(RuleComponent);
    fixture.autoDetectChanges();
    fixture.componentInstance.bars.set(getBarsConfig());
    await fixture.whenStable();
    service = fixture.debugElement
      .query(By.directive(XyChartComponent))
      .injector.get(ChartInteractionService);
  });

  it('draws the template in the chart for the hovered mark', async () => {
    expect(getRule()).toBeNull();
    await moveTo(getBars()[1]);
    const rule = getDefined(getRule());
    expect(rule).toBeInstanceOf(SVGLineElement);
    expect(rule.ownerSVGElement).toBe(
      fixture.nativeElement.querySelector('svg.vic-chart-svg')
    );
    expect(rule.dataset['state']).toBe('AK');
    const bar = getBars()[1].getBoundingClientRect();
    expect(rule.getBoundingClientRect().x).toBeCloseTo(
      bar.x + bar.width / 2,
      1
    );
  });

  it('updates the same element when another mark is hovered', async () => {
    await moveTo(getBars()[1]);
    const rule = getRule();
    await moveTo(getBars()[0]);
    expect(getRule()).toBe(rule);
    expect(rule?.dataset['state']).toBe('AL');
  });

  it('removes the template when no mark is hovered', async () => {
    await moveTo(getBars()[1]);
    service.pointerLeft();
    await fixture.whenStable();
    expect(getRule()).toBeNull();
  });

  describe('while a mark is pinned', () => {
    const getState = () => getRule()?.dataset['state'];
    /** Returns the marks components in the order of the template. */
    const getMarks = (): BarsComponent<Row, string>[] =>
      fixture.debugElement
        .queryAll(By.directive(BarsComponent))
        .map(({ componentInstance }) => componentInstance);

    async function pinFromCode(marks: BarsComponent<Row, string>, i: number) {
      service.pin(getDefined(marks.markRecordFor(i)));
      await fixture.whenStable();
    }

    it('draws the mark that a click has pinned, wherever the pointer is', async () => {
      fixture.componentInstance.tooltipOptions.set(
        new VicHtmlTooltipConfigBuilder<BarRecord<Row, string>>()
          .pinOnClick(true)
          .getConfig()
      );
      await moveTo(getBars()[1]);
      const rule = getRule();
      getBars()[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await moveTo(getBars()[0]);
      expect(service.hoveredMark()?.index).toBe(0);
      expect(getState()).toBe('AK');
      service.pointerLeft();
      await fixture.whenStable();
      expect(getState()).toBe('AK');
      expect(getRule()).toBe(rule);
    });

    it('draws a mark that is pinned from code', async () => {
      await pinFromCode(getMarks()[0], 1);
      expect(getState()).toBe('AK');
      await moveTo(getBars()[0]);
      expect(getState()).toBe('AK');
    });

    it('draws the pinned mark where a new config draws it', async () => {
      await pinFromCode(getMarks()[0], 1);
      const x = getRule()?.getAttribute('x1');
      fixture.componentInstance.bars.set(getBarsConfig([...rows, rowAZ]));
      await fixture.whenStable();
      expect(getState()).toBe('AK');
      expect(getRule()?.getAttribute('x1')).not.toBe(x);
    });

    it('draws the hovered mark once the mark is unpinned', async () => {
      await pinFromCode(getMarks()[0], 1);
      await moveTo(getBars()[0]);
      expect(getState()).toBe('AK');
      service.unpin();
      await fixture.whenStable();
      expect(getState()).toBe('AL');
    });

    it('is removed once the mark is unpinned if no mark is hovered', async () => {
      await pinFromCode(getMarks()[0], 1);
      expect(getState()).toBe('AK');
      service.unpin();
      await fixture.whenStable();
      expect(getRule()).toBeNull();
    });

    it('draws nothing if the mark is of a marks component with another config', async () => {
      fixture.componentInstance.otherBars.set(getBarsConfig());
      await fixture.whenStable();
      await pinFromCode(getMarks()[1], 1);
      expect(service.pinnedMark()?.config).toBe(
        fixture.componentInstance.otherBars()
      );
      expect(getRule()).toBeNull();
      // The first two bars are those of the config of the template.
      await moveTo(getBars()[0]);
      expect(service.hoveredMark()?.config).toBe(
        fixture.componentInstance.bars()
      );
      expect(getRule()).toBeNull();
    });
  });
});
