import { effect } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, Subscription, firstValueFrom, skip } from 'rxjs';
import { ChartLayoutService, Ranges } from './chart-layout.service';
import { VicChartConfigBuilder } from './config/chart-builder';
import { getDefined } from '../../testing/get-defined';

describe('ChartLayoutService', () => {
  let service: ChartLayoutService;
  let subscriptions: Subscription;

  const margin = { top: 10, right: 20, bottom: 30, left: 40 };

  function collect<T>(obs: Observable<T>): T[] {
    const values: T[] = [];
    subscriptions.add(obs.subscribe((v) => values.push(v)));
    return values;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [ChartLayoutService] });
    service = TestBed.inject(ChartLayoutService);
    subscriptions = new Subscription();
  });

  afterEach(() => {
    subscriptions.unsubscribe();
  });

  describe('before a config is set', () => {
    it('has no dimensions or ranges and does not emit ranges', () => {
      const ranges = collect(service.ranges$);
      expect(ranges).toEqual([]);
      expect(service.strategy()).toBeUndefined();
      expect(service.svgDimensions()).toBeNull();
      expect(service.ranges()).toBeNull();
    });

    it('ignores a nullish config', () => {
      service.setConfig(null);
      service.setConfig(undefined);
      expect(service.config()).toBeNull();
    });
  });

  describe('ranges', () => {
    it('are computed from svg dimensions and margin', () => {
      const ranges = collect(service.ranges$);
      service.setConfig(
        new VicChartConfigBuilder()
          .scalingStrategy('fixed')
          .maxWidth(600)
          .maxHeight(400)
          .margin(margin)
          .getConfig()
      );
      const expected: Ranges = { x: [40, 580], y: [370, 10] };
      expect(ranges).toEqual([expected]);
      expect(service.ranges()).toEqual(expected);
    });

    it('emit synchronously to a subscriber added after the config was set', () => {
      service.setConfig(
        new VicChartConfigBuilder()
          .scalingStrategy('fixed')
          .maxWidth(600)
          .maxHeight(400)
          .margin(margin)
          .getConfig()
      );
      const ranges = collect(service.ranges$);
      expect(ranges).toEqual([{ x: [40, 580], y: [370, 10] }]);
    });

    it('update when the margin changes', () => {
      const ranges = collect(service.ranges$);
      const builder = new VicChartConfigBuilder()
        .scalingStrategy('fixed')
        .maxWidth(600)
        .maxHeight(400);
      service.setConfig(builder.margin(margin).getConfig());
      service.setConfig(
        builder.margin({ top: 0, right: 0, bottom: 0, left: 0 }).getConfig()
      );
      expect(ranges).toEqual([
        { x: [40, 580], y: [370, 10] },
        { x: [0, 600], y: [400, 0] },
      ]);
    });
  });

  describe('de-duplication', () => {
    it('does not change state when a deep-equal config is set', () => {
      const ranges = collect(service.ranges$);
      const getConfig = () =>
        new VicChartConfigBuilder()
          .scalingStrategy('fixed')
          .maxWidth(600)
          .maxHeight(400)
          .margin({ ...margin })
          .getConfig();
      const first = getConfig();
      service.setConfig(first);
      service.setConfig(getConfig());
      service.setConfig(getConfig());
      expect(service.config()).toBe(first);
      expect(service.margin()).toBe(first.margin);
      expect(ranges.length).toBe(1);
    });

    it('does not re-emit ranges when a config change does not affect them', () => {
      const ranges = collect(service.ranges$);
      const builder = new VicChartConfigBuilder()
        .scalingStrategy('fixed')
        .maxWidth(600)
        .maxHeight(400)
        .margin(margin);
      service.setConfig(builder.transitionDuration(250).getConfig());
      service.setConfig(builder.transitionDuration(500).getConfig());
      expect(ranges.length).toBe(1);
      expect(service.transitionDuration()).toBe(500);
    });

    it('keeps the last dimensions when new ones are not positive', () => {
      const ranges = collect(service.ranges$);
      service.setConfig(
        new VicChartConfigBuilder()
          .scalingStrategy('fixed')
          .maxWidth(600)
          .maxHeight(400)
          .margin(margin)
          .getConfig()
      );
      service.setConfig({
        ...getDefined(service.config()),
        height: 0,
      });
      expect(ranges.length).toBe(1);
      expect(service.svgDimensions()).toEqual({ width: 600, height: 400 });
    });
  });

  describe('scaling strategies', () => {
    it("'fixed' uses the configured width and height", () => {
      service.setConfig(
        new VicChartConfigBuilder()
          .scalingStrategy('fixed')
          .maxWidth(500)
          .maxHeight(250)
          .margin(margin)
          .getConfig()
      );
      expect(service.strategy()).toBe('fixed');
      expect(service.svgDimensions()).toEqual({ width: 500, height: 250 });
    });

    it("'viewbox' uses the config's viewBox dimensions", () => {
      const config = new VicChartConfigBuilder()
        .scalingStrategy('viewbox')
        .aspectRatio(2)
        .margin(margin)
        .getConfig();
      service.setConfig(config);
      expect(service.configuredWidth()).toBeNull();
      expect(service.svgDimensions()).toEqual({
        width: config.viewBoxX,
        height: config.viewBoxY,
      });
      expect(service.svgDimensions()).toEqual({ width: 800, height: 400 });
    });

    describe("'responsive-width'", () => {
      let container: HTMLDivElement;
      let svg: SVGSVGElement;

      beforeEach(() => {
        container = document.createElement('div');
        container.style.width = '400.4px';
        svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        container.appendChild(svg);
        document.body.appendChild(container);
      });

      afterEach(() => {
        container.remove();
      });

      /** Resolves once the container has been measured and ranges exist. */
      async function firstMeasurement(): Promise<void> {
        await firstValueFrom(service.ranges$);
      }

      it('has no dimensions or ranges before the container has been measured', () => {
        const ranges = collect(service.ranges$);
        service.setConfig(
          new VicChartConfigBuilder()
            .scalingStrategy('responsive-width')
            .maxWidth(800)
            .maxHeight(400)
            .margin(margin)
            .getConfig()
        );
        service.connectElements(container, svg);
        expect(service.svgDimensions()).toBeNull();
        expect(ranges).toEqual([]);
      });

      it('uses the rounded measured width and the aspect ratio for height', async () => {
        service.setConfig(
          new VicChartConfigBuilder()
            .scalingStrategy('responsive-width')
            .maxWidth(800)
            .maxHeight(400)
            .margin(margin)
            .getConfig()
        );
        service.connectElements(container, svg);
        await firstMeasurement();
        expect(service.svgDimensions()).toEqual({ width: 400, height: 200 });
        expect(service.ranges()).toEqual({ x: [40, 380], y: [170, 10] });
      });

      it('uses the configured height when the height is fixed', async () => {
        service.setConfig(
          new VicChartConfigBuilder()
            .scalingStrategy('responsive-width')
            .maxWidth(800)
            .maxHeight(300)
            .fixedHeight(true)
            .margin(margin)
            .getConfig()
        );
        service.connectElements(container, svg);
        await firstMeasurement();
        expect(service.svgDimensions()).toEqual({ width: 400, height: 300 });
      });

      it('updates dimensions and emits ranges once when the container is resized', async () => {
        service.setConfig(
          new VicChartConfigBuilder()
            .scalingStrategy('responsive-width')
            .maxWidth(800)
            .maxHeight(400)
            .margin(margin)
            .getConfig()
        );
        service.connectElements(container, svg);
        await firstMeasurement();
        const ranges = collect(service.ranges$);
        const next = firstValueFrom(service.ranges$.pipe(skip(1)));
        container.style.width = '600px';
        await next;
        expect(service.svgDimensions()).toEqual({ width: 600, height: 300 });
        expect(ranges).toEqual([
          { x: [40, 380], y: [170, 10] },
          { x: [40, 580], y: [270, 10] },
        ]);
      });
    });
  });

  describe('svgElement', () => {
    it('is null until the elements are connected', () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      expect(service.svgElement()).toBeNull();
      service.connectElements(document.createElement('div'), svg);
      expect(service.svgElement()).toBe(svg);
    });
  });

  it('does not make an effect that sets the config depend on what a subscriber reads', () => {
    let runs = 0;
    const getConfig = (duration: number) =>
      new VicChartConfigBuilder()
        .scalingStrategy('fixed')
        .maxWidth(600)
        .maxHeight(400)
        .transitionDuration(duration)
        .getConfig();
    subscriptions.add(
      service.ranges$.subscribe(() => service.transitionDuration())
    );
    TestBed.runInInjectionContext(() =>
      effect(() => {
        runs++;
        service.setConfig(getConfig(100));
      })
    );
    TestBed.tick();
    service.setConfig(getConfig(200));
    TestBed.tick();
    expect(runs).toBe(1);
  });

  describe('getViewBoxScale', () => {
    it('returns 1:1 before an svg element is connected', () => {
      expect(service.getViewBoxScale()).toEqual({ x: 1, y: 1 });
    });
  });
});
