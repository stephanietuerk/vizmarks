import {
  Injectable,
  NgZone,
  Signal,
  WritableSignal,
  computed,
  effect,
  inject,
  isDevMode,
  signal,
  untracked,
} from '@angular/core';
import { ChartLayoutService } from '../charts/chart/chart-layout.service';
import {
  ChartPointerReceiver,
  VIC_CHART_POINTER_LISTENER,
} from './chart-pointer-listener';
import { InteractiveMarks } from './interactive-marks';
import { ChartPoint, MarkRecord } from './mark-record';

/** A click on a chart. */
export interface ChartClick {
  /** Describes the mark that was clicked, or null if the click was on none. */
  readonly markRecord: MarkRecord | null;
  readonly point: ChartPoint;
}

/** One call to `register`. A marks component that registers again gets a new one. */
interface Registration {
  readonly drawCount: WritableSignal<number>;
  readonly element: Element;
  readonly marks: InteractiveMarks;
}

interface PointerPosition {
  readonly point: ChartPoint;
  readonly target: Element | null;
}

/** Where a mark record came from. */
interface Source {
  /** How many times the marks component had drawn when it was asked. */
  readonly drawCount: number;
  readonly registration: Registration;
}

interface Resolved extends Source {
  readonly markRecord: MarkRecord;
}

/**
 * Holds the hovered mark of a chart, and the mark that a consumer has pinned.
 *
 * Provided at the chart component level so that the chart's marks and any content projected
 *  into it share a single instance. Marks register themselves and answer for the positions
 *  they draw at; anything else in the chart reads the signals.
 *
 * The service has no policy. It does not know about tooltips or actions, and a click does
 *  not pin. The marks are asked for the hovered mark only when a signal that depends on it is
 *  read, and for a clicked mark only if there is a click handler.
 */
@Injectable()
export class ChartInteractionService implements ChartPointerReceiver {
  private readonly layout = inject(ChartLayoutService);
  private readonly listener = inject(VIC_CHART_POINTER_LISTENER);
  private readonly ngZone = inject(NgZone);

  private readonly registrations = signal<readonly Registration[]>([]);
  /** Has no custom equality: the element under a pointer that has not moved can change. */
  private readonly position = signal<PointerPosition | null>(null);
  private readonly _pinnedMark = signal<MarkRecord | null>(null);

  private readonly clickHandlers = new Set<{
    readonly handler: (click: ChartClick) => void;
  }>();

  /** The source of each mark record that this service has reported or pinned. */
  private readonly sources = new WeakMap<MarkRecord, Source>();

  private readonly resolvedHover = computed(
    () => {
      const registrations = this.registrations();
      // A draw by any marks component can change what is at the pointer.
      registrations.forEach(({ drawCount }) => drawCount());
      return this.resolve(this.position(), registrations);
    },
    { equal: isSameDrawnMark }
  );

  /** The pointer's position in chart coordinates, or null while it is outside the chart. */
  readonly pointer: Signal<ChartPoint | null> = computed(
    () => this.position()?.point ?? null,
    { equal: (a, b) => a?.x === b?.x && a?.y === b?.y }
  );

  /**
   * Describes the hovered mark, or null if there is none. The record keeps its identity while the
   *  pointer stays on the same mark and its marks component does not draw, so that consumers run
   *  only when another mark is hovered or the mark is drawn again.
   */
  readonly hoveredMark: Signal<MarkRecord | null> = computed(
    () => this.resolvedHover()?.markRecord ?? null
  );

  /** Describes the mark that a consumer has pinned, or null if there is none. */
  readonly pinnedMark: Signal<MarkRecord | null> =
    this._pinnedMark.asReadonly();

  /** Describes the pinned mark if there is one, and otherwise the hovered mark. */
  readonly activeMark: Signal<MarkRecord | null> = computed(
    () => this.pinnedMark() ?? this.hoveredMark()
  );

  constructor() {
    effect((onCleanup) => {
      const svg = this.layout.svgElement();
      if (!svg) return;
      const unlisten = untracked(() =>
        this.ngZone.runOutsideAngular(() => this.listener.listen(svg, this))
      );
      onCleanup(unlisten);
    });
  }

  /**
   * Adds a marks component to those that are asked what is at the pointer. The component that is
   *  last in the DOM, and so painted on top, is asked first. The first mark record that a component
   *  returns is used.
   *
   * @param element The element that the component draws in, which gives its place in the DOM.
   * @returns A function that removes the component and clears its hovered and pinned marks. The
   *  component calls it when it is destroyed.
   */
  register(marks: InteractiveMarks, element: Element): () => void {
    const registration: Registration = {
      drawCount: signal(0),
      element,
      marks,
    };
    this.registrations.update((current) => [...current, registration]);
    return () => {
      this.registrations.update((current) =>
        current.filter((other) => other !== registration)
      );
      if (this.getPinnedRegistration() === registration) {
        this.unpin();
      }
    };
  }

  /**
   * Reports that a registered marks component has drawn. The component calls it after each draw.
   *
   * The hovered mark is found again at the current pointer, and has a new record if this component
   *  draws it, even if it represents the same datum. A pinned mark of this component gets a new
   *  record, or is unpinned if the component draws no mark for the same datum. The datum is the
   *  same only if it is the same object at the same index.
   */
  marksDrawn(marks: InteractiveMarks): void {
    untracked(this.registrations)
      .filter((registration) => registration.marks === marks)
      .forEach((registration) => {
        registration.drawCount.update((count) => count + 1);
        this.refreshPinnedMark(registration);
      });
  }

  /**
   * Calls a function on each click in the chart, with what the click was on.
   *  Runs in the Angular zone.
   *
   * @returns A function that removes the handler.
   */
  onClick(handler: (click: ChartClick) => void): () => void {
    const entry = { handler };
    this.clickHandlers.add(entry);
    return () => this.clickHandlers.delete(entry);
  }

  /**
   * Keeps a mark active until `unpin` is called, its marks component is unregistered, or that
   *  component draws no mark for the same datum.
   *
   * Ignores the record, and logs a warning in development mode, if no registered marks component
   *  currently draws the mark from the config of the record. If the mark has moved since the record
   *  was made, `pinnedMark` is its current record.
   *
   * @param markRecord A record from a signal of this service, from the `markRecordFor` method of a
   *  marks component in this chart, or from the `group` of either.
   */
  pin(markRecord: MarkRecord): void {
    const current = untracked(() => this.findCurrentRecord(markRecord));
    if (current) {
      this._pinnedMark.set(current);
    } else if (isDevMode()) {
      console.warn(
        '[ChartInteractionService] The mark record passed to `pin` was ignored, because it does not describe a mark that is currently drawn in this chart. Either the record is outdated, for example because it was made before the marks were drawn from a new config, or it belongs to another chart. Get a current record from the `markRecordFor` method of a marks component in this chart, or from a signal of this service, each time you call `pin`.'
      );
    }
  }

  unpin(): void {
    this._pinnedMark.set(null);
  }

  /** Reports that the pointer is at a point in the chart. Called by the pointer listener. */
  pointerMoved(point: ChartPoint, target: Element | null): void {
    this.position.set({ point, target });
  }

  /** Reports that the pointer has left the chart. Called by the pointer listener. */
  pointerLeft(): void {
    this.position.set(null);
  }

  /** Reports a click in the chart. Called by the pointer listener. */
  clicked(point: ChartPoint, target: Element | null): void {
    if (!this.clickHandlers.size) return;
    const resolved = this.resolve(
      { point, target },
      untracked(this.registrations)
    );
    const click: ChartClick = {
      markRecord: resolved?.markRecord ?? null,
      point,
    };
    this.ngZone.run(() =>
      [...this.clickHandlers].forEach(({ handler }) => handler(click))
    );
  }

  /**
   * Whether a mark record came from a marks component. The config of the record does not tell,
   *  because marks components can share a config.
   *
   * @internal
   */
  isFrom(marks: InteractiveMarks, markRecord: MarkRecord): boolean {
    return this.sources.get(markRecord)?.registration.marks === marks;
  }

  private getPinnedRegistration(): Registration | undefined {
    const pinnedMark = untracked(this._pinnedMark);
    return pinnedMark ? this.sources.get(pinnedMark)?.registration : undefined;
  }

  /**
   * Returns the current record of a mark, and stores its source. It is the given record, unless the
   *  mark has moved since that was made. Returns null if the mark is not drawn.
   *
   * A record that this service has not reported does not say which marks component it came from, so
   *  each is asked for its mark at the same index.
   */
  private findCurrentRecord(markRecord: MarkRecord): MarkRecord | null {
    const source = this.sources.get(markRecord);
    const candidates = this.registrations().filter(
      (registration) => !source || registration === source.registration
    );
    for (const registration of sortTopmostFirst(candidates)) {
      if (source?.drawCount === registration.drawCount()) return markRecord;
      const drawn = registration.marks.markRecordFor(markRecord.index);
      if (drawn && isSameMark(drawn, markRecord)) {
        const current = isSamePlace(drawn, markRecord) ? markRecord : drawn;
        this.setSource(current, registration);
        return current;
      }
    }
    return null;
  }

  private setSource(
    markRecord: MarkRecord,
    registration: Registration
  ): Source {
    const source = {
      drawCount: untracked(registration.drawCount),
      registration,
    };
    this.sources.set(markRecord, source);
    return source;
  }

  private refreshPinnedMark(registration: Registration): void {
    const pinnedMark = untracked(this._pinnedMark);
    if (!pinnedMark || this.getPinnedRegistration() !== registration) return;
    const markRecord = untracked(() =>
      registration.marks.markRecordFor(pinnedMark.index)
    );
    if (markRecord && markRecord.datum === pinnedMark.datum) {
      this.setSource(markRecord, registration);
      this._pinnedMark.set(markRecord);
    } else {
      this.unpin();
    }
  }

  private resolve(
    position: PointerPosition | null,
    registrations: readonly Registration[]
  ): Resolved | null {
    if (!position) return null;
    const { point } = position;
    // A draw can remove the element that was under the pointer.
    const target = position.target?.isConnected ? position.target : null;
    // Untracked so that signals a marks component reads do not decide when it is asked.
    return untracked(() => {
      for (const registration of sortTopmostFirst(registrations)) {
        const markRecord = registration.marks.markRecordAt(point, target);
        if (markRecord) {
          return { ...this.setSource(markRecord, registration), markRecord };
        }
      }
      return null;
    });
  }
}

/**
 * Sorts by the current place in the DOM. It cannot be done once at registration, because a
 *  marks component registers before its element is attached.
 */
function sortTopmostFirst(
  registrations: readonly Registration[]
): Registration[] {
  return [...registrations].sort((a, b) => {
    const position = a.element.compareDocumentPosition(b.element);
    if (position & Node.DOCUMENT_POSITION_DISCONNECTED) return 0;
    if (position & Node.DOCUMENT_POSITION_FOLLOWING) return 1;
    return position & Node.DOCUMENT_POSITION_PRECEDING ? -1 : 0;
  });
}

function isSameDrawnMark(a: Resolved | null, b: Resolved | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.registration === b.registration &&
    a.drawCount === b.drawCount &&
    isSameMark(a.markRecord, b.markRecord)
  );
}

/**
 * Compares the element of the mark as well as its datum, because rows are not always distinct: two
 *  geographies without data both have an undefined datum. The element also tells marks components
 *  that share a config apart.
 */
function isSameMark(a: MarkRecord, b: MarkRecord): boolean {
  return (
    a.config === b.config &&
    a.index === b.index &&
    a.datum === b.datum &&
    a.element === b.element
  );
}

function isSamePlace(a: MarkRecord, b: MarkRecord): boolean {
  return (
    a.anchor.x === b.anchor.x &&
    a.anchor.y === b.anchor.y &&
    a.bounds.x === b.bounds.x &&
    a.bounds.y === b.bounds.y &&
    a.bounds.height === b.bounds.height &&
    a.bounds.width === b.bounds.width
  );
}
