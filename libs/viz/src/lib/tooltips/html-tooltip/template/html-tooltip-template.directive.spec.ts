import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BarsInteraction } from '../../../bars/bars-interaction';
import { VicBarsModule } from '../../../bars/bars.module';
import { VicBarsConfigBuilder } from '../../../bars/config/bars-builder';
import { BarsConfig } from '../../../bars/config/bars-config';
import { VicChartModule } from '../../../charts/chart.module';
import { VicChartConfigBuilder } from '../../../charts/chart/config/chart-builder';
import { XyChartComponent } from '../../../charts/xy-chart/xy-chart.component';
import { ChartInteractionService } from '../../../interaction/chart-interaction.service';
import { getDefined } from '../../../testing/get-defined';
import { TooltipPositionBuilder } from '../config/position/tooltip-position-builder';
import { VicHtmlTooltipModule } from '../html-tooltip.module';
import { VicHtmlTooltipTemplateConfigBuilder } from './html-tooltip-template-builder';
import {
  HtmlTooltipTemplateConfig,
  HtmlTooltipTemplateConfigFunction,
} from './html-tooltip-template-config';

interface Row {
  state: string;
  value: number;
}

const rows: Row[] = [
  { state: 'AL', value: 10 },
  { state: 'AK', value: 5 },
  { state: 'AZ', value: 8 },
];

function getBarsConfig(
  data: Row[] = rows,
  datumClass = 'first'
): BarsConfig<Row, string> {
  return new VicBarsConfigBuilder<Row, string>()
    .data(data)
    .datumClass(datumClass)
    .vertical((bars) =>
      bars
        .x((x) => x.valueAccessor((d) => d.state))
        .y((y) => y.valueAccessor((d) => d.value).formatSpecifier('.1f'))
    )
    .getConfig();
}

function getChartConfig(scalingStrategy: 'fixed' | 'viewbox') {
  return new VicChartConfigBuilder()
    .scalingStrategy(scalingStrategy)
    .maxWidth(600)
    .maxHeight(400)
    .margin({ top: 10, right: 20, bottom: 30, left: 40 })
    .transitionDuration(0)
    .getConfig();
}

@Component({
  selector: 'vic-test-html-tooltip-template',
  template: `
    <div style="padding: 150px 0 2000px 100px">
      <div class="scroller" [style.width.px]="width()" [style.height.px]="450">
        <vic-xy-chart [config]="chartConfig()">
          <ng-container svg-elements>
            @if (first(); as config) {
              <svg:g vic-primary-marks-bars [config]="config" />
            }
            @if (second(); as config) {
              <svg:g vic-primary-marks-bars [config]="config" />
            }
          </ng-container>
          @if (hasTooltip()) {
            <ng-template
              [vicHtmlTooltip]="first()"
              [vicHtmlTooltipOptions]="options()"
              let-bar
            >
              <p class="content first-content">
                {{ bar.datum.state }} {{ bar.formatted.y }}
              </p>
            </ng-template>
          }
          <ng-template [vicHtmlTooltip]="second()" let-bar>
            <p class="content second-content">{{ bar.datum.state }}</p>
          </ng-template>
        </vic-xy-chart>
        @if (isScrollable()) {
          <div style="height: 1000px"></div>
        }
      </div>
    </div>
  `,
  styles: `
    .content {
      margin: 0;
      width: 80px;
      height: 30px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VicBarsModule, VicChartModule, VicHtmlTooltipModule],
})
class TooltipComponent {
  readonly chartConfig = signal(getChartConfig('fixed'));
  readonly first = signal<BarsConfig<Row, string> | null>(null);
  readonly hasTooltip = signal(true);
  readonly isScrollable = signal(false);
  readonly options = signal<
    | HtmlTooltipTemplateConfig
    | HtmlTooltipTemplateConfigFunction<BarsInteraction<Row, string>>
    | undefined
  >(undefined);
  readonly second = signal<BarsConfig<Row, string> | null>(null);
  readonly width = signal(600);
}

describe('ng-template[vicHtmlTooltip]', () => {
  let fixture: ComponentFixture<TooltipComponent>;
  let host: TooltipComponent;
  let service: ChartInteractionService;

  const build = () => new VicHtmlTooltipTemplateConfigBuilder();
  const getBar = (i: number, datumClass = 'first'): SVGRectElement =>
    getDefined(
      fixture.nativeElement.querySelectorAll(`.${datumClass} .vic-bars-bar`)[i]
    );
  const getPanels = (): HTMLElement[] => [
    ...document.querySelectorAll<HTMLElement>('.vic-html-tooltip-overlay'),
  ];
  const getPanel = (): HTMLElement => getDefined(getPanels()[0]);
  const getText = (): string | undefined => getPanels()[0]?.textContent?.trim();
  const getBackdrop = (): HTMLElement | null =>
    document.querySelector('.vic-html-tooltip-backdrop');

  /** Returns a place in an element, as fractions of its size, in the window. */
  function getPlace(element: Element, x = 0.5, y = 0.5) {
    const rect = element.getBoundingClientRect();
    return { x: rect.x + rect.width * x, y: rect.y + rect.height * y };
  }

  async function dispatch(
    type: string,
    element: Element,
    place = getPlace(element)
  ): Promise<void> {
    element.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        clientX: place.x,
        clientY: place.y,
      })
    );
    await fixture.whenStable();
  }

  /** Waits for the bars to be where they are drawn; a transition of 0 ms ends in a later frame. */
  async function settle(): Promise<void> {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 50));
    await fixture.whenStable();
  }

  async function press(key: string): Promise<void> {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, key })
    );
    await fixture.whenStable();
  }

  /** Expects the bottom center of the tooltip to be 2 pixels above a place in the window. */
  function expectAbove(place: { x: number; y: number }): void {
    const bottom = getPlace(getPanel(), 0.5, 1);
    expect(Math.abs(bottom.x - place.x))
      .withContext('x')
      .toBeLessThan(1);
    expect(Math.abs(bottom.y - (place.y - 2)))
      .withContext('y')
      .toBeLessThan(1);
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(TooltipComponent);
    host = fixture.componentInstance;
    // The chart is drawn first, so that two marks can be added to it.
    fixture.autoDetectChanges();
    host.first.set(getBarsConfig());
    await settle();
    service = fixture.debugElement
      .query(By.directive(XyChartComponent))
      .injector.get(ChartInteractionService);
  });

  afterEach(() => {
    window.scrollTo(0, 0);
    fixture.destroy();
    expect(getPanels()).toEqual([]);
    expect(getBackdrop()).toBeNull();
  });

  describe('while hovered', () => {
    it('shows the template for the hovered datum above the anchor of the interaction', async () => {
      expect(getPanels()).toEqual([]);
      await dispatch('pointermove', getBar(1), getPlace(getBar(1), 0.1, 0.1));
      expect(getText()).toBe('AK 5.0');
      expectAbove(getPlace(getBar(1)));
      expect(getComputedStyle(getPanel()).pointerEvents).toBe('none');
      expect(getPanel().style.minWidth).toBe('');
      expect(getBackdrop()).toBeNull();
    });

    it('moves the same tooltip to another datum', async () => {
      await dispatch('pointermove', getBar(1));
      const panel = getPanel();
      await dispatch('pointermove', getBar(0));
      expect(getPanels()).toEqual([panel]);
      expect(getText()).toBe('AL 10.0');
      expectAbove(getPlace(getBar(0)));
    });

    it('closes when the pointer is on no datum', async () => {
      await dispatch('pointermove', getBar(1));
      await dispatch(
        'pointermove',
        fixture.nativeElement.querySelector('svg.vic-chart-svg')
      );
      expect(getPanels()).toEqual([]);
    });

    it('closes when it is removed from the template', async () => {
      await dispatch('pointermove', getBar(1));
      host.hasTooltip.set(false);
      await fixture.whenStable();
      expect(getPanels()).toEqual([]);
    });

    it('shows new values when the marks draw', async () => {
      await dispatch('pointermove', getBar(1));
      host.first.set(getBarsConfig(rows.map((d) => ({ ...d, value: 7 }))));
      await settle();
      expect(getText()).toBe('AK 7.0');
      expectAbove(getPlace(getBar(1)));
    });

    it('does nothing on a click or Escape', async () => {
      await dispatch('pointermove', getBar(1));
      const panel = getPanel();
      await dispatch('click', getBar(1));
      expect(service.pinned()).toBeNull();
      await press('Escape');
      expect(getPanels()).toEqual([panel]);
    });

    it('shows only the tooltip with the config of the hovered marks component', async () => {
      host.second.set(getBarsConfig(rows, 'second'));
      await settle();
      await dispatch('pointermove', getBar(0, 'second'));
      expect(getPanels().length).toBe(1);
      expect(getPanel().querySelector('.second-content')).not.toBeNull();
      await dispatch('pointermove', getBar(0));
      expect(getPanels().length).toBe(1);
      expect(getPanel().querySelector('.first-content')).not.toBeNull();
    });
  });

  describe('position', () => {
    it('follows the pointer with the pointer anchor', async () => {
      host.options.set(build().anchor('pointer').getConfig());
      const bar = getBar(0);
      await dispatch('pointermove', bar, getPlace(bar, 0.2, 0.3));
      expectAbove(getPlace(bar, 0.2, 0.3));
      await dispatch('pointermove', bar, getPlace(bar, 0.8, 0.6));
      expectAbove(getPlace(bar, 0.8, 0.6));
    });

    (['mark', 'pointer'] as const).forEach((anchor) => {
      it(`is correct in a chart that is scaled by its viewBox, with the ${anchor} anchor`, async () => {
        host.options.set(build().anchor(anchor).getConfig());
        host.chartConfig.set(getChartConfig('viewbox'));
        host.width.set(300);
        await settle();
        const svg = fixture.nativeElement.querySelector('svg.vic-chart-svg');
        expect(svg.getBoundingClientRect().width).toBe(300);
        expect(svg.viewBox.baseVal.width).toBe(800);
        await dispatch('pointermove', getBar(2));
        expectAbove(getPlace(getBar(2)));
      });
    });

    it('is correct when the page is scrolled, before and while the tooltip is open', async () => {
      window.scrollTo(0, 60);
      expect(window.scrollY).toBe(60);
      await dispatch('pointermove', getBar(0));
      expectAbove(getPlace(getBar(0)));
      const { y } = getPlace(getPanel());
      window.scrollTo(0, 100);
      await new Promise((resolve) => requestAnimationFrame(resolve));
      expect(getPlace(getPanel()).y).toBeCloseTo(y - 40, 0);
      expectAbove(getPlace(getBar(0)));
    });

    it('is correct when an element around the chart is scrolled while the tooltip is open', async () => {
      host.isScrollable.set(true);
      await fixture.whenStable();
      const scroller = fixture.nativeElement.querySelector('.scroller');
      scroller.style.overflow = 'auto';
      await dispatch('pointermove', getBar(0));
      const { y } = getPlace(getPanel());
      scroller.scrollTop = 40;
      await new Promise((resolve) => requestAnimationFrame(resolve));
      expect(getPlace(getPanel()).y).toBeCloseTo(y - 40, 0);
      expectAbove(getPlace(getBar(0)));
    });

    it('uses a fixed position and an offset', async () => {
      const position = new TooltipPositionBuilder()
        .fromCenter()
        .attachTopLeft()
        .getPosition();
      host.options.set(
        build().position(position).offset({ x: 5, y: -10 }).getConfig()
      );
      await dispatch('pointermove', getBar(0));
      const corner = getPlace(getPanel(), 0, 0);
      const center = getPlace(getBar(0));
      expect(Math.abs(corner.x - center.x - 5)).toBeLessThan(1);
      expect(Math.abs(corner.y - center.y - 10)).toBeLessThan(1);
      expect(getPanel().classList).toContain('position-top-left');
    });
  });

  describe('options function', () => {
    it('is given the interaction and its state, and sets the options for each datum', async () => {
      const calls: string[] = [];
      host.options.set((bar, state) => {
        calls.push(`${bar.datum.state} ${state}`);
        return build()
          .pinOnClick(true)
          .panelClass(`panel-${bar.values.x}`)
          .size((size) => size.width(bar.datum.value * 20))
          .getConfig();
      });
      await dispatch('pointermove', getBar(0));
      expect(calls).toEqual(['AL hovered']);
      expect(getPanel().classList).toContain('panel-AL');
      expect(getPanel().offsetWidth).toBe(200);
      await dispatch('pointermove', getBar(1));
      expect(getPanel().classList).toContain('panel-AK');
      expect(getPanel().classList).not.toContain('panel-AL');
      expect(getPanel().offsetWidth).toBe(100);
      expectAbove(getPlace(getBar(1)));
      await dispatch('click', getBar(1));
      expect(calls[calls.length - 1]).toBe('AK pinned');
    });

    it('shows nothing for a datum that it returns null for', async () => {
      host.options.set((bar) =>
        bar.datum.state === 'AK' ? null : build().getConfig()
      );
      await dispatch('pointermove', getBar(1));
      expect(getPanels()).toEqual([]);
      await dispatch('pointermove', getBar(0));
      expect(getText()).toBe('AL 10.0');
      await dispatch('pointermove', getBar(1));
      expect(getPanels()).toEqual([]);
    });

    it('does not leave a datum pinned if it returns null for the pinned state', async () => {
      host.options.set((_, state) =>
        state === 'pinned' ? null : build().pinOnClick(true).getConfig()
      );
      await dispatch('pointermove', getBar(1));
      await dispatch('click', getBar(1));
      expect(service.pinned()).toBeNull();
      expect(getText()).toBe('AK 5.0');
    });
  });

  describe('pinOnClick', () => {
    beforeEach(async () => {
      host.options.set(build().pinOnClick(true).getConfig());
      await fixture.whenStable();
    });

    /** Pins the bar at an index and takes the pointer out of the chart. */
    async function pin(i: number): Promise<void> {
      await dispatch('pointermove', getBar(i));
      await dispatch('click', getBar(i));
      service.pointerLeft();
      await fixture.whenStable();
    }

    it('keeps the tooltip open, with a backdrop and pointer events', async () => {
      await pin(1);
      expect(service.pinned()?.index).toBe(1);
      expect(getText()).toBe('AK 5.0');
      expect(getBackdrop()).not.toBeNull();
      expect(getComputedStyle(getPanel()).pointerEvents).toBe('auto');
      expectAbove(getPlace(getBar(1)));
      await dispatch('pointermove', getBar(0));
      expect(getText()).toBe('AK 5.0');
    });

    it('unpins on a click on the backdrop', async () => {
      await pin(1);
      getDefined(getBackdrop()).click();
      await fixture.whenStable();
      expect(service.pinned()).toBeNull();
      expect(getPanels()).toEqual([]);
      expect(getBackdrop()).toBeNull();
    });

    it('unpins on Escape and on no other key', async () => {
      await pin(1);
      await press('Enter');
      expect(service.pinned()).not.toBeNull();
      await press('Escape');
      expect(service.pinned()).toBeNull();
      expect(getPanels()).toEqual([]);
    });

    // B-232
    describe('if the options turn it off while a datum is pinned', () => {
      beforeEach(async () => {
        await pin(1);
        host.options.set(build().pinOnClick(false).getConfig());
        await fixture.whenStable();
      });

      it('stays open until the backdrop is clicked, and does not pin again', async () => {
        expect(getText()).toBe('AK 5.0');
        getDefined(getBackdrop()).click();
        await fixture.whenStable();
        expect(service.pinned()).toBeNull();
        expect(getPanels()).toEqual([]);
        await dispatch('click', getBar(1));
        expect(service.pinned()).toBeNull();
      });

      it('stays open until Escape is pressed', async () => {
        expect(getText()).toBe('AK 5.0');
        await press('Escape');
        expect(service.pinned()).toBeNull();
        expect(getPanels()).toEqual([]);
      });
    });

    it('does not pin a click on no datum or on another marks component', async () => {
      host.second.set(getBarsConfig(rows, 'second'));
      await settle();
      await dispatch(
        'click',
        fixture.nativeElement.querySelector('svg.vic-chart-svg')
      );
      expect(service.pinned()).toBeNull();
      await dispatch('click', getBar(0, 'second'));
      expect(service.pinned()).toBeNull();
    });

    it('stays where the click was with the pointer anchor', async () => {
      host.options.set(build().pinOnClick(true).anchor('pointer').getConfig());
      const place = getPlace(getBar(0), 0.2, 0.3);
      await dispatch('pointermove', getBar(0), place);
      await dispatch('click', getBar(0), place);
      await dispatch('pointermove', getBar(0), getPlace(getBar(0), 0.8, 0.8));
      expectAbove(place);
    });

    it('has no backdrop if it is turned off, and pins another datum on a click', async () => {
      host.options.set(build().pinOnClick(true).hasBackdrop(false).getConfig());
      await pin(1);
      expect(getBackdrop()).toBeNull();
      await dispatch('click', getBar(0));
      expect(getText()).toBe('AL 10.0');
      await press('Escape');
      expect(service.pinned()).toBeNull();
    });

    it('stays open for the same row when the marks draw from a new config', async () => {
      await pin(1);
      host.first.set(getBarsConfig([rows[0], rows[1]]));
      await settle();
      expect(service.pinned()?.config).toBe(host.first());
      expect(getText()).toBe('AK 5.0');
      expectAbove(getPlace(getBar(1)));
    });

    it('unpins when the tooltip is removed from the template', async () => {
      await pin(1);
      host.hasTooltip.set(false);
      await fixture.whenStable();
      expect(service.pinned()).toBeNull();
      expect(getBackdrop()).toBeNull();
    });
  });

  it('shows a datum that something else pins, and leaves the unpinning to it', async () => {
    await dispatch('pointermove', getBar(1));
    service.pin(getDefined(service.hovered()));
    service.pointerLeft();
    await fixture.whenStable();
    expect(getText()).toBe('AK 5.0');
    expect(getBackdrop()).toBeNull();
    await press('Escape');
    expect(service.pinned()).not.toBeNull();
    service.unpin();
    await fixture.whenStable();
    expect(getPanels()).toEqual([]);
  });
});
