import {
  Component,
  ElementRef,
  NgZone,
  effect,
  inject,
  input,
  provideZoneChangeDetection,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ChartLayoutService } from '../charts/chart/chart-layout.service';
import { XyChartComponent } from '../charts/xy-chart/xy-chart.component';
import {
  ChartClick,
  ChartInteractionService,
} from './chart-interaction.service';
import {
  ChartPointerListener,
  VIC_CHART_POINTER_LISTENER,
} from './chart-pointer-listener';
import { InteractiveMark } from './interactive-mark';
import { ChartPoint, MarkInteraction } from './mark-interaction';

/** Draws each row in a column, and builds a new interaction on every call. */
class StubMark<Datum = string> implements InteractiveMark<
  MarkInteraction<Datum>
> {
  readonly config = {};
  calls = 0;

  /** `data` and `width`, the width of a column, are what the mark draws. */
  constructor(
    public data: Datum[],
    public width = 10
  ) {}

  interactionAt(pointer: ChartPoint): MarkInteraction<Datum> | null {
    this.calls++;
    return this.interactionFor(Math.floor(pointer.x / this.width));
  }

  interactionFor(index: number): MarkInteraction<Datum> | null {
    if (index < 0 || index >= this.data.length) return null;
    return {
      anchor: { x: (index + 0.5) * this.width, y: 0 },
      bounds: {
        x: index * this.width,
        y: 0,
        width: this.width,
        height: 10,
      },
      color: 'red',
      config: this.config,
      datum: this.data[index],
      element: null,
      formatted: {},
      group: [],
      index,
      values: {},
    };
  }
}

/** A mark that registers in its constructor, before its element is in the document. */
@Component({
  selector: '[vic-test-mark]',
  template: '',
})
class TestMarkComponent implements InteractiveMark {
  readonly name = input.required<string>();

  constructor() {
    inject(ChartInteractionService).register(
      this,
      inject<ElementRef<Element>>(ElementRef).nativeElement
    );
  }

  interactionAt(pointer: ChartPoint): MarkInteraction | null {
    return new StubMark([this.name()]).interactionAt(pointer);
  }

  interactionFor(index: number): MarkInteraction | null {
    return new StubMark([this.name()]).interactionFor(index);
  }
}

@Component({
  selector: 'vic-test-overlapping-marks',
  template: `
    <vic-xy-chart>
      <ng-container svg-elements>
        @if (showFirst()) {
          <svg:g vic-test-mark name="first" />
        }
        <svg:g vic-test-mark name="second" />
        @if (showThird()) {
          <svg:g vic-test-mark name="third" />
        }
      </ng-container>
    </vic-xy-chart>
  `,
  imports: [TestMarkComponent, XyChartComponent],
})
class OverlappingMarksComponent {
  readonly showFirst = signal(false);
  readonly showThird = signal(false);
}

describe('ChartInteractionService with marks in a template', () => {
  it('asks the mark painted on top first, whenever each was created', () => {
    const fixture = TestBed.createComponent(OverlappingMarksComponent);
    fixture.detectChanges();
    const service = fixture.debugElement
      .query(By.directive(XyChartComponent))
      .injector.get(ChartInteractionService);
    service.pointerMoved({ x: 5, y: 5 }, null);
    expect(service.hovered()?.datum).toBe('second');
    fixture.componentInstance.showFirst.set(true);
    fixture.detectChanges();
    expect(service.hovered()?.datum).toBe('second');
    fixture.componentInstance.showThird.set(true);
    fixture.detectChanges();
    expect(service.hovered()?.datum).toBe('third');
  });
});

describe('ChartInteractionService', () => {
  let service: ChartInteractionService;
  let listener: jasmine.SpyObj<ChartPointerListener>;
  let unlisten: jasmine.Spy;

  let host: SVGSVGElement;

  function addElement(before: Element | null = null): SVGGElement {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    return host.insertBefore(g, before);
  }

  /** Registers a mark with an element after those of the marks registered before it. */
  function register(mark: InteractiveMark): () => void {
    return service.register(mark, addElement());
  }

  const inA = { x: 5, y: 5 };
  const alsoInA = { x: 6, y: 5 };
  const inB = { x: 15, y: 5 };
  const outside = { x: 500, y: 5 };

  beforeEach(() => {
    host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    document.body.appendChild(host);
    unlisten = jasmine.createSpy('unlisten');
    listener = jasmine.createSpyObj<ChartPointerListener>('listener', [
      'listen',
    ]);
    listener.listen.and.returnValue(unlisten);
    TestBed.configureTestingModule({
      providers: [
        ChartLayoutService,
        ChartInteractionService,
        { provide: VIC_CHART_POINTER_LISTENER, useValue: listener },
        provideZoneChangeDetection(),
      ],
    });
    service = TestBed.inject(ChartInteractionService);
  });

  afterEach(() => host.remove());

  it('starts with nothing', () => {
    expect(service.pointer()).toBeNull();
    expect(service.hovered()).toBeNull();
    expect(service.pinned()).toBeNull();
    expect(service.active()).toBeNull();
  });

  describe('listening', () => {
    it('gives the listener the svg element and itself, and stops when destroyed', () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      TestBed.tick();
      expect(listener.listen).not.toHaveBeenCalled();
      TestBed.inject(ChartLayoutService).connectElements(
        document.createElement('div'),
        svg
      );
      TestBed.tick();
      expect(listener.listen).toHaveBeenCalledOnceWith(svg, service);
      expect(unlisten).not.toHaveBeenCalled();
      TestBed.resetTestingModule();
      expect(unlisten).toHaveBeenCalledTimes(1);
    });
  });

  describe('hovered', () => {
    it('follows the pointer', () => {
      register(new StubMark(['a', 'b']));
      service.pointerMoved(inA, null);
      expect(service.pointer()).toEqual(inA);
      expect(service.hovered()?.datum).toBe('a');
      service.pointerMoved(inB, null);
      expect(service.hovered()?.datum).toBe('b');
      service.pointerMoved(outside, null);
      expect(service.pointer()).toEqual(outside);
      expect(service.hovered()).toBeNull();
    });

    it('is cleared, with the pointer, when the pointer leaves', () => {
      register(new StubMark(['a']));
      service.pointerMoved(inA, null);
      expect(service.hovered()).not.toBeNull();
      service.pointerLeft();
      expect(service.pointer()).toBeNull();
      expect(service.hovered()).toBeNull();
    });

    it('keeps its identity while the datum is unchanged', () => {
      register(new StubMark(['a', 'b']));
      service.pointerMoved(inA, null);
      const first = service.hovered();
      service.pointerMoved(alsoInA, null);
      expect(service.hovered()).toBe(first);
      service.pointerMoved(inB, null);
      expect(service.hovered()).not.toBe(first);
    });

    it('runs consumers only when the datum changes', () => {
      const seen: unknown[] = [];
      register(new StubMark(['a', 'b']));
      TestBed.runInInjectionContext(() =>
        effect(() => seen.push(service.hovered()?.datum))
      );
      for (const point of [inA, alsoInA, inA, inB]) {
        service.pointerMoved(point, null);
        TestBed.tick();
      }
      expect(seen).toEqual(['a', 'b']);
    });

    it('changes between rows that are equal', () => {
      register(new StubMark(['same', 'same']));
      service.pointerMoved(inA, null);
      const first = service.hovered();
      service.pointerMoved(inB, null);
      expect(service.hovered()).not.toBe(first);
      expect(service.hovered()?.index).toBe(1);
    });

    it('changes between elements that have no datum', () => {
      const mark = new StubMark<string>([]);
      const base = new StubMark(['a']).interactionAt(inA);
      const withoutDatum = (element: SVGGraphicsElement) =>
        ({ ...base, datum: undefined, element }) as unknown as ReturnType<
          StubMark['interactionAt']
        >;
      const [g1, g2] = [addElement(), addElement()];
      spyOn(mark, 'interactionAt').and.returnValues(
        withoutDatum(g1),
        withoutDatum(g2)
      );
      register(mark);
      service.pointerMoved(inA, g1);
      expect(service.hovered()?.element).toBe(g1);
      service.pointerMoved(inA, g2);
      expect(service.hovered()?.element).toBe(g2);
    });

    it('passes the target to the mark', () => {
      const mark: InteractiveMark = new StubMark(['a']);
      const interactionAt = spyOn(mark, 'interactionAt').and.callThrough();
      const target = addElement();
      register(mark);
      service.pointerMoved(inA, target);
      service.hovered();
      expect(interactionAt).toHaveBeenCalledOnceWith(inA, target);
    });

    it('does not pass on a target that has been removed', () => {
      const mark: InteractiveMark = new StubMark(['a']);
      const interactionAt = spyOn(mark, 'interactionAt').and.callThrough();
      const target = addElement();
      register(mark);
      service.pointerMoved(inA, target);
      target.remove();
      service.hovered();
      expect(interactionAt).toHaveBeenCalledOnceWith(inA, null);
    });
  });

  describe('asking the marks', () => {
    it('asks the mark that is last in the DOM first, and stops at the first answer', () => {
      const below = new StubMark(['below a', 'below b']);
      const above = new StubMark(['above a']);
      register(below);
      register(above);
      service.pointerMoved(inA, null);
      expect(service.hovered()?.datum).toBe('above a');
      expect(below.calls).toBe(0);
      service.pointerMoved(inB, null);
      expect(service.hovered()?.datum).toBe('below b');
    });

    it('asks by place in the DOM, not by order of registration', () => {
      const above = new StubMark(['above']);
      const aboveElement = addElement();
      service.register(above, aboveElement);
      service.register(new StubMark(['below']), addElement(aboveElement));
      service.pointerMoved(inA, null);
      expect(service.hovered()?.datum).toBe('above');
    });

    it('does not ask until something reads, and then once for each position', () => {
      const mark = new StubMark(['a']);
      register(mark);
      service.pointerMoved(inA, null);
      service.pointerMoved(alsoInA, null);
      service.clicked(inA, null);
      service.markDrawn(mark);
      expect(service.pointer()).toEqual(alsoInA);
      expect(mark.calls).toBe(0);
      service.hovered();
      service.active();
      expect(mark.calls).toBe(1);
    });
  });

  describe('pinning', () => {
    it('makes active the pinned interaction until it is unpinned', () => {
      register(new StubMark(['a', 'b']));
      service.pointerMoved(inA, null);
      const a = service.hovered();
      expect(service.active()).toBe(a);
      if (!a) return;
      service.pin(a);
      service.pointerMoved(inB, null);
      expect(service.pinned()).toBe(a);
      expect(service.active()).toBe(a);
      expect(service.hovered()?.datum).toBe('b');
      service.pointerLeft();
      expect(service.active()).toBe(a);
      service.pointerMoved(inB, null);
      service.unpin();
      expect(service.pinned()).toBeNull();
      expect(service.active()?.datum).toBe('b');
    });
  });

  describe('onClick', () => {
    let clicks: ChartClick[];
    let stop: () => void;

    beforeEach(() => {
      clicks = [];
      stop = service.onClick((click) => clicks.push(click));
    });

    it('reports each click, without pinning', () => {
      register(new StubMark(['a']));
      service.clicked(inA, null);
      service.clicked(inA, null);
      expect(clicks.map((click) => click.point)).toEqual([inA, inA]);
      expect(clicks.map((click) => click.interaction?.datum)).toEqual([
        'a',
        'a',
      ]);
      expect(service.pinned()).toBeNull();
      expect(service.hovered()).toBeNull();
    });

    it('reports a click that is not on a datum', () => {
      register(new StubMark(['a']));
      service.clicked(outside, null);
      expect(clicks).toEqual([{ interaction: null, point: outside }]);
    });

    it('calls every handler, and does not call one that has been removed', () => {
      const other = jasmine.createSpy('other');
      service.onClick(other);
      service.clicked(inA, null);
      stop();
      service.clicked(inA, null);
      expect(clicks.length).toBe(1);
      expect(other).toHaveBeenCalledTimes(2);
    });

    it('calls handlers in the Angular zone', () => {
      let inZone = false;
      service.onClick(() => (inZone = NgZone.isInAngularZone()));
      TestBed.inject(NgZone).runOutsideAngular(() =>
        service.clicked(inA, null)
      );
      expect(inZone).toBeTrue();
    });

    it('does not report earlier clicks to a new handler', () => {
      const late = jasmine.createSpy('late');
      service.clicked(inA, null);
      service.onClick(late);
      expect(late).not.toHaveBeenCalled();
    });
  });

  describe('markDrawn', () => {
    it('makes hovered a new interaction for the same datum', () => {
      const mark = new StubMark(['a', 'b']);
      register(mark);
      service.pointerMoved(inA, null);
      const first = service.hovered();
      mark.width = 20;
      service.markDrawn(mark);
      expect(service.hovered()).not.toBe(first);
      expect(service.hovered()?.datum).toBe('a');
      expect(service.hovered()?.bounds.width).toBe(20);
      expect(service.hovered()?.anchor.x).toBe(10);
    });

    it('runs consumers of hovered once', () => {
      const mark = new StubMark(['a']);
      let runs = 0;
      register(mark);
      service.pointerMoved(inA, null);
      TestBed.runInInjectionContext(() =>
        effect(() => {
          service.hovered();
          runs++;
        })
      );
      TestBed.tick();
      service.markDrawn(mark);
      TestBed.tick();
      TestBed.tick();
      expect(runs).toBe(2);
    });

    it('clears hovered if nothing is drawn at the pointer', () => {
      const mark = new StubMark(['a']);
      register(mark);
      service.pointerMoved(inA, null);
      expect(service.hovered()).not.toBeNull();
      mark.data = [];
      service.markDrawn(mark);
      expect(service.hovered()).toBeNull();
    });

    it('keeps hovered if another mark draws elsewhere', () => {
      const other = new StubMark<string>([]);
      register(new StubMark(['a']));
      register(other);
      service.pointerMoved(inA, null);
      const first = service.hovered();
      service.markDrawn(other);
      expect(service.hovered()).toBe(first);
    });

    it('makes hovered the interaction of a mark that has drawn on top', () => {
      const above = new StubMark<string>([]);
      register(new StubMark(['below']));
      register(above);
      service.pointerMoved(inA, null);
      expect(service.hovered()?.datum).toBe('below');
      above.data = ['above'];
      service.markDrawn(above);
      expect(service.hovered()?.datum).toBe('above');
    });

    it('does not change the order in which marks are asked', () => {
      const below = new StubMark(['below']);
      register(below);
      register(new StubMark(['above']));
      service.pointerMoved(inA, null);
      service.markDrawn(below);
      expect(service.hovered()?.datum).toBe('above');
    });

    it('does nothing for a mark that is not registered', () => {
      const mark = new StubMark(['a']);
      register(mark)();
      service.pointerMoved(inA, null);
      service.markDrawn(mark);
      expect(service.hovered()).toBeNull();
      expect(mark.calls).toBe(0);
    });

    describe('with a pinned interaction', () => {
      const a = { name: 'a' };
      const b = { name: 'b' };
      let mark: StubMark<{ name: string }>;
      let pinned: MarkInteraction | null;

      beforeEach(() => {
        mark = new StubMark([a, b]);
        register(mark);
        service.pointerMoved(inB, null);
        pinned = service.hovered();
        if (pinned) service.pin(pinned);
        service.pointerLeft();
        expect(service.pinned()?.datum).toBe(b);
      });

      it('refreshes it when the datum has moved', () => {
        mark.width = 100;
        service.markDrawn(mark);
        expect(service.pinned()).not.toBe(pinned);
        expect(service.pinned()?.datum).toBe(b);
        expect(service.pinned()?.anchor.x).toBe(150);
        expect(service.pinned()?.bounds).toEqual({
          x: 100,
          y: 0,
          width: 100,
          height: 10,
        });
      });

      it('refreshes it on every draw', () => {
        mark.width = 100;
        service.markDrawn(mark);
        mark.width = 1000;
        service.markDrawn(mark);
        expect(service.pinned()?.bounds.width).toBe(1000);
      });

      it('clears a refreshed one when its mark is unregistered', () => {
        const other = new StubMark(['other']);
        const unregister = register(other);
        service.pointerMoved(inA, null);
        const hovered = service.hovered();
        if (hovered) service.pin(hovered);
        service.markDrawn(other);
        expect(service.pinned()?.datum).toBe('other');
        unregister();
        expect(service.pinned()).toBeNull();
      });

      it('unpins it if the datum is gone', () => {
        mark.data = [a];
        service.markDrawn(mark);
        expect(service.pinned()).toBeNull();
      });

      it('unpins it if there is a new row object at its index', () => {
        mark.data = [a, { ...b }];
        service.markDrawn(mark);
        expect(service.pinned()).toBeNull();
      });

      it('leaves it if another mark draws', () => {
        const other = new StubMark(['x', 'y']);
        register(other);
        service.markDrawn(other);
        expect(service.pinned()).toBe(pinned);
      });
    });
  });

  describe('unregistering a mark', () => {
    it('clears its hovered and pinned interactions', () => {
      const unregister = register(new StubMark(['a']));
      service.pointerMoved(inA, null);
      const hovered = service.hovered();
      if (hovered) service.pin(hovered);
      expect(service.pinned()).not.toBeNull();
      unregister();
      expect(service.hovered()).toBeNull();
      expect(service.pinned()).toBeNull();
      expect(service.active()).toBeNull();
    });

    it('leaves the pinned interaction of another mark', () => {
      register(new StubMark(['a']));
      const unregisterOther = register(new StubMark<string>([]));
      service.pointerMoved(inA, null);
      const a = service.hovered();
      if (a) service.pin(a);
      unregisterOther();
      expect(a).not.toBeNull();
      expect(service.pinned()).toBe(a);
    });

    it('asks the remaining marks at the same point', () => {
      register(new StubMark(['below']));
      const unregister = register(new StubMark(['above']));
      service.pointerMoved(inA, null);
      expect(service.hovered()?.datum).toBe('above');
      unregister();
      expect(service.hovered()?.datum).toBe('below');
    });

    it('stops asking it', () => {
      const mark = new StubMark(['a']);
      register(mark)();
      service.pointerMoved(inA, null);
      expect(service.hovered()).toBeNull();
      expect(mark.calls).toBe(0);
    });
  });
});
