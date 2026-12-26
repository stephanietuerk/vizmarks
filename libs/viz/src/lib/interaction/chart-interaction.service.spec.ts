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
import { InteractiveMarks } from './interactive-marks';
import { getDefined } from '../testing/get-defined';
import { ChartPoint, MarkRecord } from './mark-record';

/** Draws a column for each row, and builds a new mark record on every call. */
class StubMarks<Datum = string> implements InteractiveMarks<MarkRecord<Datum>> {
  calls = 0;
  element: SVGGraphicsElement | null = null;

  /** `data` and `width`, the width of a column, are what the marks component draws. */
  constructor(
    public data: Datum[],
    public width = 10,
    public config = {}
  ) {}

  markRecordAt(pointer: ChartPoint): MarkRecord<Datum> | null {
    this.calls++;
    return this.markRecordFor(Math.floor(pointer.x / this.width));
  }

  markRecordFor(index: number): MarkRecord<Datum> | null {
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
      element: this.element,
      formatted: {},
      group: [],
      index,
      values: {},
    };
  }
}

/** A marks component that registers in its constructor, before its element is in the document. */
@Component({
  selector: '[vic-test-marks]',
  template: '',
})
class TestMarksComponent implements InteractiveMarks {
  readonly name = input.required<string>();

  constructor() {
    inject(ChartInteractionService).register(
      this,
      inject<ElementRef<Element>>(ElementRef).nativeElement
    );
  }

  markRecordAt(pointer: ChartPoint): MarkRecord | null {
    return new StubMarks([this.name()]).markRecordAt(pointer);
  }

  markRecordFor(index: number): MarkRecord | null {
    return new StubMarks([this.name()]).markRecordFor(index);
  }
}

@Component({
  selector: 'vic-test-overlapping-marks',
  template: `
    <vic-xy-chart>
      <ng-container svg-elements>
        @if (showFirst()) {
          <svg:g vic-test-marks name="first" />
        }
        <svg:g vic-test-marks name="second" />
        @if (showThird()) {
          <svg:g vic-test-marks name="third" />
        }
      </ng-container>
    </vic-xy-chart>
  `,
  imports: [TestMarksComponent, XyChartComponent],
})
class OverlappingMarksComponent {
  readonly showFirst = signal(false);
  readonly showThird = signal(false);
}

describe('ChartInteractionService with marks in a template', () => {
  it('asks the marks component painted on top first, whenever each was created', () => {
    const fixture = TestBed.createComponent(OverlappingMarksComponent);
    fixture.detectChanges();
    const service = fixture.debugElement
      .query(By.directive(XyChartComponent))
      .injector.get(ChartInteractionService);
    service.pointerMoved({ x: 5, y: 5 }, null);
    expect(service.hoveredMark()?.datum).toBe('second');
    fixture.componentInstance.showFirst.set(true);
    fixture.detectChanges();
    expect(service.hoveredMark()?.datum).toBe('second');
    fixture.componentInstance.showThird.set(true);
    fixture.detectChanges();
    expect(service.hoveredMark()?.datum).toBe('third');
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

  /**
   * Registers a marks component with an element after those of the components registered before
   *  it.
   */
  function register(marks: InteractiveMarks): () => void {
    return service.register(marks, addElement());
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
    expect(service.hoveredMark()).toBeNull();
    expect(service.pinnedMark()).toBeNull();
    expect(service.activeMark()).toBeNull();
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

  describe('hoveredMark', () => {
    it('follows the pointer', () => {
      register(new StubMarks(['a', 'b']));
      service.pointerMoved(inA, null);
      expect(service.pointer()).toEqual(inA);
      expect(service.hoveredMark()?.datum).toBe('a');
      service.pointerMoved(inB, null);
      expect(service.hoveredMark()?.datum).toBe('b');
      service.pointerMoved(outside, null);
      expect(service.pointer()).toEqual(outside);
      expect(service.hoveredMark()).toBeNull();
    });

    it('is cleared, with the pointer, when the pointer leaves', () => {
      register(new StubMarks(['a']));
      service.pointerMoved(inA, null);
      expect(service.hoveredMark()).not.toBeNull();
      service.pointerLeft();
      expect(service.pointer()).toBeNull();
      expect(service.hoveredMark()).toBeNull();
    });

    it('keeps its identity while the pointer is on the same mark', () => {
      register(new StubMarks(['a', 'b']));
      service.pointerMoved(inA, null);
      const first = service.hoveredMark();
      service.pointerMoved(alsoInA, null);
      expect(service.hoveredMark()).toBe(first);
      service.pointerMoved(inB, null);
      expect(service.hoveredMark()).not.toBe(first);
    });

    it('runs consumers only when another mark is hovered', () => {
      const seen: unknown[] = [];
      register(new StubMarks(['a', 'b']));
      TestBed.runInInjectionContext(() =>
        effect(() => seen.push(service.hoveredMark()?.datum))
      );
      for (const point of [inA, alsoInA, inA, inB]) {
        service.pointerMoved(point, null);
        TestBed.tick();
      }
      expect(seen).toEqual(['a', 'b']);
    });

    it('changes between the marks of rows that are equal', () => {
      register(new StubMarks(['same', 'same']));
      service.pointerMoved(inA, null);
      const first = service.hoveredMark();
      service.pointerMoved(inB, null);
      expect(service.hoveredMark()).not.toBe(first);
      expect(service.hoveredMark()?.index).toBe(1);
    });

    it('changes between marks that have no datum', () => {
      const marks = new StubMarks<string>([]);
      const base = new StubMarks(['a']).markRecordAt(inA);
      const withoutDatum = (element: SVGGraphicsElement) =>
        ({ ...base, datum: undefined, element }) as unknown as ReturnType<
          StubMarks['markRecordAt']
        >;
      const [g1, g2] = [addElement(), addElement()];
      spyOn(marks, 'markRecordAt').and.returnValues(
        withoutDatum(g1),
        withoutDatum(g2)
      );
      register(marks);
      service.pointerMoved(inA, g1);
      expect(service.hoveredMark()?.element).toBe(g1);
      service.pointerMoved(inA, g2);
      expect(service.hoveredMark()?.element).toBe(g2);
    });

    it('passes the target to the marks component', () => {
      const marks: InteractiveMarks = new StubMarks(['a']);
      const markRecordAt = spyOn(marks, 'markRecordAt').and.callThrough();
      const target = addElement();
      register(marks);
      service.pointerMoved(inA, target);
      service.hoveredMark();
      expect(markRecordAt).toHaveBeenCalledOnceWith(inA, target);
    });

    it('does not pass on a target that has been removed', () => {
      const marks: InteractiveMarks = new StubMarks(['a']);
      const markRecordAt = spyOn(marks, 'markRecordAt').and.callThrough();
      const target = addElement();
      register(marks);
      service.pointerMoved(inA, target);
      target.remove();
      service.hoveredMark();
      expect(markRecordAt).toHaveBeenCalledOnceWith(inA, null);
    });
  });

  describe('asking the marks', () => {
    it('asks the marks component that is last in the DOM first, and stops at the first answer', () => {
      const below = new StubMarks(['below a', 'below b']);
      const above = new StubMarks(['above a']);
      register(below);
      register(above);
      service.pointerMoved(inA, null);
      expect(service.hoveredMark()?.datum).toBe('above a');
      expect(below.calls).toBe(0);
      service.pointerMoved(inB, null);
      expect(service.hoveredMark()?.datum).toBe('below b');
    });

    it('asks by place in the DOM, not by order of registration', () => {
      const above = new StubMarks(['above']);
      const aboveElement = addElement();
      service.register(above, aboveElement);
      service.register(new StubMarks(['below']), addElement(aboveElement));
      service.pointerMoved(inA, null);
      expect(service.hoveredMark()?.datum).toBe('above');
    });

    it('does not ask until something reads, and then once for each position', () => {
      const marks = new StubMarks(['a']);
      register(marks);
      service.pointerMoved(inA, null);
      service.pointerMoved(alsoInA, null);
      service.clicked(inA, null);
      service.marksDrawn(marks);
      expect(service.pointer()).toEqual(alsoInA);
      expect(marks.calls).toBe(0);
      service.hoveredMark();
      service.activeMark();
      expect(marks.calls).toBe(1);
    });
  });

  describe('pinning', () => {
    it('makes the pinned mark the active mark until it is unpinned', () => {
      register(new StubMarks(['a', 'b']));
      service.pointerMoved(inA, null);
      const a = service.hoveredMark();
      expect(service.activeMark()).toBe(a);
      if (!a) return;
      service.pin(a);
      service.pointerMoved(inB, null);
      expect(service.pinnedMark()).toBe(a);
      expect(service.activeMark()).toBe(a);
      expect(service.hoveredMark()?.datum).toBe('b');
      service.pointerLeft();
      expect(service.activeMark()).toBe(a);
      service.pointerMoved(inB, null);
      service.unpin();
      expect(service.pinnedMark()).toBeNull();
      expect(service.activeMark()?.datum).toBe('b');
    });
  });

  describe('pinning a record that the service has not reported', () => {
    const a = { name: 'a' };
    const b = { name: 'b' };
    let marks: StubMarks<{ name: string }>;
    let unregister: () => void;
    let record: MarkRecord;

    beforeEach(() => {
      marks = new StubMarks([a, b]);
      unregister = register(marks);
      record = getDefined(marks.markRecordFor(1));
    });

    it('pins that record, and knows its marks component', () => {
      const other = new StubMarks([a, b]);
      register(other);
      service.pin(record);
      expect(service.pinnedMark()).toBe(record);
      expect(service.activeMark()).toBe(record);
      expect(service.isFrom(marks, record)).toBeTrue();
      expect(service.isFrom(other, record)).toBeFalse();
    });

    it('tells marks components that share a config apart by the element of the mark', () => {
      const other = new StubMarks([a, b], 10, marks.config);
      other.element = addElement();
      marks.element = addElement();
      register(other);
      record = getDefined(marks.markRecordFor(1));
      service.pin(record);
      expect(service.isFrom(marks, record)).toBeTrue();
      expect(service.isFrom(other, record)).toBeFalse();
    });

    it('refreshes it when its marks component draws', () => {
      service.pin(record);
      marks.config = {};
      marks.width = 100;
      service.marksDrawn(marks);
      expect(service.pinnedMark()?.datum).toBe(b);
      expect(service.pinnedMark()?.config).toBe(marks.config);
      expect(service.pinnedMark()?.bounds.width).toBe(100);
    });

    it('unpins it if there is a new row object at its index', () => {
      service.pin(record);
      marks.data = [a, { ...b }];
      service.marksDrawn(marks);
      expect(service.pinnedMark()).toBeNull();
      service.pointerMoved(inA, null);
      expect(service.activeMark()?.datum).toBe(a);
    });

    it('unpins it when its marks component is unregistered', () => {
      service.pin(record);
      unregister();
      expect(service.pinnedMark()).toBeNull();
    });

    it('pins the current record if the mark has moved', () => {
      marks.width = 100;
      service.marksDrawn(marks);
      service.pin(record);
      expect(service.pinnedMark()?.datum).toBe(b);
      expect(service.pinnedMark()?.bounds.x).toBe(100);
    });

    it('does not make its caller depend on what the marks component reads', () => {
      const data = signal([a, b]);
      spyOn(marks, 'markRecordFor').and.callFake((index) => ({
        ...record,
        group: [],
        datum: data()[index],
      }));
      let runs = 0;
      TestBed.runInInjectionContext(() =>
        effect(() => {
          runs++;
          service.pin(record);
        })
      );
      TestBed.tick();
      data.set([b, a]);
      TestBed.tick();
      expect(runs).toBe(1);
    });
  });

  describe('pinning a record of a mark that is not drawn', () => {
    let marks: StubMarks;
    let pinned: MarkRecord;
    let warn: jasmine.Spy;

    beforeEach(() => {
      warn = spyOn(console, 'warn');
      marks = new StubMarks(['a', 'b']);
      register(marks);
      service.pointerMoved(inA, null);
      pinned = getDefined(service.hoveredMark());
      service.pin(pinned);
      service.pointerMoved(inB, null);
    });

    it('only warns if its marks component is not registered', () => {
      service.pin(getDefined(new StubMarks(['a']).markRecordFor(0)));
      expect(service.pinnedMark()).toBe(pinned);
      expect(warn).toHaveBeenCalledOnceWith(
        jasmine.stringContaining('[ChartInteractionService]')
      );
    });

    it('only warns if its marks component has been unregistered', () => {
      const other = new StubMarks(['other']);
      const unregister = register(other);
      service.pointerMoved(inA, null);
      const reported = getDefined(service.hoveredMark());
      expect(reported.datum).toBe('other');
      unregister();
      expect(warn).not.toHaveBeenCalled();
      service.pin(reported);
      expect(service.pinnedMark()).toBe(pinned);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('only warns if the marks are drawn from another config', () => {
      const reported = getDefined(service.hoveredMark());
      const notReported = getDefined(marks.markRecordFor(1));
      service.unpin();
      marks.config = {};
      service.marksDrawn(marks);
      expect(warn).not.toHaveBeenCalled();
      service.pin(reported);
      expect(service.pinnedMark()).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
      service.pin(notReported);
      expect(service.pinnedMark()).toBeNull();
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('does not warn in production mode', () => {
      const angularGlobal = globalThis as { ngDevMode?: unknown };
      const { ngDevMode } = angularGlobal;
      const record = getDefined(new StubMarks(['a']).markRecordFor(0));
      angularGlobal.ngDevMode = false;
      try {
        service.pin(record);
      } finally {
        angularGlobal.ngDevMode = ngDevMode;
      }
      expect(service.pinnedMark()).toBe(pinned);
      expect(warn).not.toHaveBeenCalled();
      service.pin(record);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  describe('pinning and unpinning a mark that is drawn', () => {
    let marks: StubMarks;
    let warn: jasmine.Spy;

    beforeEach(() => {
      warn = spyOn(console, 'warn');
      marks = new StubMarks(['a', 'b']);
      register(marks);
    });

    it('does not warn when the mark is pinned, moved or not, or unpinned', () => {
      service.pointerMoved(inA, null);
      service.pin(getDefined(service.hoveredMark()));
      const beforeMove = getDefined(marks.markRecordFor(1));
      marks.width = 100;
      service.marksDrawn(marks);
      service.pin(beforeMove);
      expect(service.pinnedMark()?.datum).toBe('b');
      service.unpin();
      service.unpin();
      expect(warn).not.toHaveBeenCalled();
    });

    it('does not warn when a draw unpins the mark', () => {
      service.pin(getDefined(marks.markRecordFor(1)));
      marks.data = ['a'];
      service.marksDrawn(marks);
      expect(service.pinnedMark()).toBeNull();
      expect(warn).not.toHaveBeenCalled();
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
      register(new StubMarks(['a']));
      service.clicked(inA, null);
      service.clicked(inA, null);
      expect(clicks.map((click) => click.point)).toEqual([inA, inA]);
      expect(clicks.map((click) => click.markRecord?.datum)).toEqual([
        'a',
        'a',
      ]);
      expect(service.pinnedMark()).toBeNull();
      expect(service.hoveredMark()).toBeNull();
    });

    it('reports a click that is not on a mark', () => {
      register(new StubMarks(['a']));
      service.clicked(outside, null);
      expect(clicks).toEqual([{ markRecord: null, point: outside }]);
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

  describe('marksDrawn', () => {
    it('gives the hovered mark a new record for the same datum', () => {
      const marks = new StubMarks(['a', 'b']);
      register(marks);
      service.pointerMoved(inA, null);
      const first = service.hoveredMark();
      marks.width = 20;
      service.marksDrawn(marks);
      expect(service.hoveredMark()).not.toBe(first);
      expect(service.hoveredMark()?.datum).toBe('a');
      expect(service.hoveredMark()?.bounds.width).toBe(20);
      expect(service.hoveredMark()?.anchor.x).toBe(10);
    });

    it('runs consumers of hoveredMark once', () => {
      const marks = new StubMarks(['a']);
      let runs = 0;
      register(marks);
      service.pointerMoved(inA, null);
      TestBed.runInInjectionContext(() =>
        effect(() => {
          service.hoveredMark();
          runs++;
        })
      );
      TestBed.tick();
      service.marksDrawn(marks);
      TestBed.tick();
      TestBed.tick();
      expect(runs).toBe(2);
    });

    it('clears hoveredMark if nothing is drawn at the pointer', () => {
      const marks = new StubMarks(['a']);
      register(marks);
      service.pointerMoved(inA, null);
      expect(service.hoveredMark()).not.toBeNull();
      marks.data = [];
      service.marksDrawn(marks);
      expect(service.hoveredMark()).toBeNull();
    });

    it('keeps hoveredMark if another marks component draws elsewhere', () => {
      const other = new StubMarks<string>([]);
      register(new StubMarks(['a']));
      register(other);
      service.pointerMoved(inA, null);
      const first = service.hoveredMark();
      service.marksDrawn(other);
      expect(service.hoveredMark()).toBe(first);
    });

    it('makes the hovered mark that of a marks component that has drawn on top', () => {
      const above = new StubMarks<string>([]);
      register(new StubMarks(['below']));
      register(above);
      service.pointerMoved(inA, null);
      expect(service.hoveredMark()?.datum).toBe('below');
      above.data = ['above'];
      service.marksDrawn(above);
      expect(service.hoveredMark()?.datum).toBe('above');
    });

    it('does not change the order in which marks are asked', () => {
      const below = new StubMarks(['below']);
      register(below);
      register(new StubMarks(['above']));
      service.pointerMoved(inA, null);
      service.marksDrawn(below);
      expect(service.hoveredMark()?.datum).toBe('above');
    });

    it('does nothing for a marks component that is not registered', () => {
      const marks = new StubMarks(['a']);
      register(marks)();
      service.pointerMoved(inA, null);
      service.marksDrawn(marks);
      expect(service.hoveredMark()).toBeNull();
      expect(marks.calls).toBe(0);
    });

    describe('with a pinned mark', () => {
      const a = { name: 'a' };
      const b = { name: 'b' };
      let marks: StubMarks<{ name: string }>;
      let pinnedMark: MarkRecord | null;

      beforeEach(() => {
        marks = new StubMarks([a, b]);
        register(marks);
        service.pointerMoved(inB, null);
        pinnedMark = service.hoveredMark();
        if (pinnedMark) service.pin(pinnedMark);
        service.pointerLeft();
        expect(service.pinnedMark()?.datum).toBe(b);
      });

      it('refreshes it when it has moved', () => {
        marks.width = 100;
        service.marksDrawn(marks);
        expect(service.pinnedMark()).not.toBe(pinnedMark);
        expect(service.pinnedMark()?.datum).toBe(b);
        expect(service.pinnedMark()?.anchor.x).toBe(150);
        expect(service.pinnedMark()?.bounds).toEqual({
          x: 100,
          y: 0,
          width: 100,
          height: 10,
        });
      });

      it('refreshes it on every draw', () => {
        marks.width = 100;
        service.marksDrawn(marks);
        marks.width = 1000;
        service.marksDrawn(marks);
        expect(service.pinnedMark()?.bounds.width).toBe(1000);
      });

      it('clears a refreshed one when its marks component is unregistered', () => {
        const other = new StubMarks(['other']);
        const unregister = register(other);
        service.pointerMoved(inA, null);
        const hoveredMark = service.hoveredMark();
        if (hoveredMark) service.pin(hoveredMark);
        service.marksDrawn(other);
        expect(service.pinnedMark()?.datum).toBe('other');
        unregister();
        expect(service.pinnedMark()).toBeNull();
      });

      it('unpins it if its datum is gone', () => {
        marks.data = [a];
        service.marksDrawn(marks);
        expect(service.pinnedMark()).toBeNull();
      });

      it('unpins it if there is a new row object at its index', () => {
        marks.data = [a, { ...b }];
        service.marksDrawn(marks);
        expect(service.pinnedMark()).toBeNull();
      });

      it('leaves it if another marks component draws', () => {
        const other = new StubMarks(['x', 'y']);
        register(other);
        service.marksDrawn(other);
        expect(service.pinnedMark()).toBe(pinnedMark);
      });
    });
  });

  describe('unregistering a marks component', () => {
    it('clears its hovered and pinned marks', () => {
      const unregister = register(new StubMarks(['a']));
      service.pointerMoved(inA, null);
      const hoveredMark = service.hoveredMark();
      if (hoveredMark) service.pin(hoveredMark);
      expect(service.pinnedMark()).not.toBeNull();
      unregister();
      expect(service.hoveredMark()).toBeNull();
      expect(service.pinnedMark()).toBeNull();
      expect(service.activeMark()).toBeNull();
    });

    it('leaves the pinned mark of another marks component', () => {
      register(new StubMarks(['a']));
      const unregisterOther = register(new StubMarks<string>([]));
      service.pointerMoved(inA, null);
      const a = service.hoveredMark();
      if (a) service.pin(a);
      unregisterOther();
      expect(a).not.toBeNull();
      expect(service.pinnedMark()).toBe(a);
    });

    it('asks the remaining marks at the same point', () => {
      register(new StubMarks(['below']));
      const unregister = register(new StubMarks(['above']));
      service.pointerMoved(inA, null);
      expect(service.hoveredMark()?.datum).toBe('above');
      unregister();
      expect(service.hoveredMark()?.datum).toBe('below');
    });

    it('stops asking it', () => {
      const marks = new StubMarks(['a']);
      register(marks)();
      service.pointerMoved(inA, null);
      expect(service.hoveredMark()).toBeNull();
      expect(marks.calls).toBe(0);
    });
  });
});
