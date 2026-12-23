import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { VicBarsModule } from '../bars/bars.module';
import { VicBarsConfigBuilder } from '../bars/config/bars-builder';
import { BarsConfig } from '../bars/config/bars-config';
import { VicChartModule } from '../charts/chart.module';
import { VicChartConfigBuilder } from '../charts/chart/config/chart-builder';
import { XyChartComponent } from '../charts/xy-chart/xy-chart.component';
import { getDefined } from '../testing/get-defined';
import { ChartInteractionService } from './chart-interaction.service';
import { InteractionTemplateDirective } from './interaction-template.directive';

interface Row {
  state: string;
  value: number;
}

const rows: Row[] = [
  { state: 'AL', value: 10 },
  { state: 'AK', value: 5 },
];

function getBarsConfig(): BarsConfig<Row, string> {
  return new VicBarsConfigBuilder<Row, string>()
    .data(rows)
    .vertical((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => d.state))
        .y((y) => y.valueAccessor((d) => d.value))
    )
    .getConfig();
}

@Component({
  selector: 'vic-test-interaction-template',
  template: `
    <vic-xy-chart [config]="chartConfig">
      <ng-container svg-elements>
        @if (bars(); as config) {
          <svg:g vic-primary-marks-bars [config]="config" />
        }
        <ng-template [vicInteraction]="bars()" let-bar>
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
    </vic-xy-chart>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InteractionTemplateDirective, VicBarsModule, VicChartModule],
})
class RuleComponent {
  readonly bars = signal<BarsConfig<Row, string> | null>(null);
  readonly chartConfig = new VicChartConfigBuilder()
    .scalingStrategy('fixed')
    .maxWidth(600)
    .maxHeight(400)
    .transitionDuration(0)
    .getConfig();
}

describe('ng-template[vicInteraction]', () => {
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

  it('draws the template in the chart for the hovered datum', async () => {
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

  it('updates the same element when another datum is hovered', async () => {
    await moveTo(getBars()[1]);
    const rule = getRule();
    await moveTo(getBars()[0]);
    expect(getRule()).toBe(rule);
    expect(rule?.dataset['state']).toBe('AL');
  });

  it('removes the template when nothing is hovered', async () => {
    await moveTo(getBars()[1]);
    service.pointerLeft();
    await fixture.whenStable();
    expect(getRule()).toBeNull();
  });

  it('draws nothing for a datum that is pinned but not hovered', async () => {
    await moveTo(getBars()[1]);
    service.pin(getDefined(service.hovered()));
    service.pointerLeft();
    await fixture.whenStable();
    expect(getRule()).toBeNull();
  });
});
