import {
  Injectable,
  NgZone,
  Signal,
  WritableSignal,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ChartLayoutService } from '../charts/chart/chart-layout.service';
import {
  ChartPointerReceiver,
  VIC_CHART_POINTER_LISTENER,
} from './chart-pointer-listener';
import { InteractiveMark } from './interactive-mark';
import { ChartPoint, MarkInteraction } from './mark-interaction';

/** A click on a chart. */
export interface ChartClick {
  /** What the click was on, or null if no mark draws anything there. */
  readonly interaction: MarkInteraction | null;
  readonly point: ChartPoint;
}

/** One call to `register`. A mark that registers again gets a new one. */
interface Registration {
  readonly drawCount: WritableSignal<number>;
  readonly element: Element;
  readonly mark: InteractiveMark;
}

interface PointerPosition {
  readonly point: ChartPoint;
  readonly target: Element | null;
}

interface Resolved {
  /** How many times the mark had drawn when it was asked. */
  readonly drawCount: number;
  readonly interaction: MarkInteraction;
  readonly registration: Registration;
}

/**
 * Holds what the pointer is on in a chart: the hovered datum, and a datum that a consumer
 *  has pinned.
 *
 * Provided at the chart component level so that the chart's marks and any content projected
 *  into it share a single instance. Marks register themselves and answer for the positions
 *  they draw at; anything else in the chart reads the signals.
 *
 * The service has no policy. It does not know about tooltips or actions, and a click does
 *  not pin. The marks are asked for the hovered interaction only when a signal that depends
 *  on it is read, and for a clicked one only if there is a click handler.
 */
@Injectable()
export class ChartInteractionService implements ChartPointerReceiver {
  private readonly layout = inject(ChartLayoutService);
  private readonly listener = inject(VIC_CHART_POINTER_LISTENER);
  private readonly ngZone = inject(NgZone);

  private readonly registrations = signal<readonly Registration[]>([]);
  /** Has no custom equality: the element under a pointer that has not moved can change. */
  private readonly position = signal<PointerPosition | null>(null);
  private readonly _pinned = signal<MarkInteraction | null>(null);

  private readonly clickHandlers = new Set<{
    readonly handler: (click: ChartClick) => void;
  }>();

  /** Which registration each interaction came from, for finding the mark of the pinned one. */
  private readonly sources = new WeakMap<MarkInteraction, Registration>();

  private readonly resolvedHover = computed(
    () => {
      const registrations = this.registrations();
      // A draw by any mark can change what is at the pointer.
      registrations.forEach(({ drawCount }) => drawCount());
      return this.resolve(this.position(), registrations);
    },
    { equal: isSameDrawnDatum }
  );

  /** The pointer's position in chart coordinates, or null while it is outside the chart. */
  readonly pointer: Signal<ChartPoint | null> = computed(
    () => this.position()?.point ?? null,
    { equal: (a, b) => a?.x === b?.x && a?.y === b?.y }
  );

  /**
   * What the pointer is on, or null. Keeps its identity while the pointer stays on the same
   *  datum and its mark does not draw, so that consumers run only when the datum changes or
   *  is drawn again.
   */
  readonly hovered: Signal<MarkInteraction | null> = computed(
    () => this.resolvedHover()?.interaction ?? null
  );

  /** The interaction that a consumer keeps in place, or null. */
  readonly pinned: Signal<MarkInteraction | null> = this._pinned.asReadonly();

  /** The pinned interaction if there is one, otherwise the hovered one. */
  readonly active: Signal<MarkInteraction | null> = computed(
    () => this.pinned() ?? this.hovered()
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
   * Adds a mark to those that are asked what is at the pointer. The mark that is last in the
   *  DOM, and so painted on top, is asked first. The first interaction that a mark returns is
   *  used.
   *
   * @param element The element that the mark draws in, which gives its place in the DOM.
   * @returns A function that removes the mark and clears its interactions. The mark calls it
   *  when it is destroyed.
   */
  register(mark: InteractiveMark, element: Element): () => void {
    const registration: Registration = { drawCount: signal(0), element, mark };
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
   * Reports that a registered mark has drawn. The mark calls it after each draw.
   *
   * `hovered` is found again at the current pointer, and is a new interaction if this mark
   *  reports it, even for the same datum. A pinned interaction of this mark is replaced by a
   *  new one for the same datum, or unpinned if the mark does not draw that datum. The datum
   *  is the same only if it is the same object at the same index.
   */
  markDrawn(mark: InteractiveMark): void {
    untracked(this.registrations)
      .filter((registration) => registration.mark === mark)
      .forEach((registration) => {
        registration.drawCount.update((count) => count + 1);
        this.refreshPinned(registration);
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
   * Keeps an interaction active until `unpin` is called, its mark is unregistered, or its
   *  mark draws without its datum. Pass an interaction that this service reported; the
   *  service does not know the mark of any other, so nothing that mark does refreshes or
   *  unpins it.
   */
  pin(interaction: MarkInteraction): void {
    this._pinned.set(interaction);
  }

  unpin(): void {
    this._pinned.set(null);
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
      interaction: resolved?.interaction ?? null,
      point,
    };
    this.ngZone.run(() =>
      [...this.clickHandlers].forEach(({ handler }) => handler(click))
    );
  }

  /**
   * Whether a mark reported an interaction. The config of an interaction does not tell,
   *  because marks can share a config.
   *
   * @internal
   */
  isFrom(mark: InteractiveMark, interaction: MarkInteraction): boolean {
    return this.sources.get(interaction)?.mark === mark;
  }

  private getPinnedRegistration(): Registration | undefined {
    const pinned = untracked(this._pinned);
    return pinned ? this.sources.get(pinned) : undefined;
  }

  private refreshPinned(registration: Registration): void {
    const pinned = untracked(this._pinned);
    if (!pinned || this.getPinnedRegistration() !== registration) return;
    const interaction = untracked(() =>
      registration.mark.interactionFor(pinned.index)
    );
    if (interaction && interaction.datum === pinned.datum) {
      this.sources.set(interaction, registration);
      this.pin(interaction);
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
    // Untracked so that signals a mark reads do not decide when it is asked.
    return untracked(() => {
      for (const registration of sortTopmostFirst(registrations)) {
        const interaction = registration.mark.interactionAt(point, target);
        if (interaction) {
          this.sources.set(interaction, registration);
          return {
            drawCount: registration.drawCount(),
            interaction,
            registration,
          };
        }
      }
      return null;
    });
  }
}

/**
 * Sorts by the current place in the DOM. It cannot be done once at registration, because a
 *  mark registers before its element is attached.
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

/**
 * Compares the element as well as the datum, because rows are not always distinct: two
 *  geographies without data both have an undefined datum.
 */
function isSameDrawnDatum(a: Resolved | null, b: Resolved | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.registration === b.registration &&
    a.drawCount === b.drawCount &&
    a.interaction.config === b.interaction.config &&
    a.interaction.index === b.interaction.index &&
    a.interaction.datum === b.interaction.datum &&
    a.interaction.element === b.interaction.element
  );
}
