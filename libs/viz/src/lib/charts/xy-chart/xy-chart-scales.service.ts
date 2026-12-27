/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable, NgZone, inject, signal, untracked } from '@angular/core';
import { BehaviorSubject, Observable, Subject, filter, map } from 'rxjs';
import { PositionScale, PositionScaleKind } from '../../core';
import { DataValue } from '../../core/types/values';
import { isSameChartMultiple } from '../../data-dimensions/ordinal/ordinal-chart-multiple/chart-multiple-datums';

export enum XyContentScale {
  x = 'x',
  y = 'y',
}

/**
 * The scales shared by an XY chart and any content projected into it.
 *
 * The domains are erased because the service does not know which values a chart's marks put
 *  on each axis. Consumers narrow them where they do know, as marks do with `XyMarksScales`.
 *  `kinds` says which kind of values each scale holds, so that consumers such as axes do not
 *  need to inspect the scales.
 */
export interface XyChartScales {
  [XyContentScale.x]: PositionScale<any>;
  [XyContentScale.y]: PositionScale<any>;
  /** The `kind` of the dimensions that the x and y scales are made from. */
  kinds: {
    readonly [XyContentScale.x]: PositionScaleKind;
    readonly [XyContentScale.y]: PositionScaleKind;
  };
  useTransition: boolean;
}

/**
 * Controls the x and y scales shared by an XY chart and any content projected into it.
 *
 * Provided at the chart component level. Primary marks create the scales from the chart's
 *  ranges and set them with `updateScales`, together with the `kind` of the dimensions they
 *  made them from; anything else in the chart reads them. Axes refuse scales that were set
 *  without kinds.
 *
 * Also holds the chart's `[multiple]`: the value of a `multiples` dimension whose datums the
 *  chart's marks draw. It is here because it decides which datums a chart draws, and so
 *  which datums its scales are for.
 */
@Injectable()
export class XyChartScalesService {
  private readonly ngZone = inject(NgZone);

  private readonly _scales = signal<XyChartScales | null>(null);

  /** Emits after every write to `_scales`, and immediately to new subscribers. */
  private readonly stateChanged = new BehaviorSubject<void>(undefined);

  /** The current scales, or null before the first update. */
  readonly scales = this._scales.asReadonly();

  private readonly _multiple = signal<DataValue | undefined>(undefined);
  private readonly multipleChanged = new Subject<void>();

  /**
   * The chart's `[multiple]`: the value of a `multiples` dimension whose datums the chart's
   *  marks draw, or undefined for a chart that is not one of a set.
   */
  readonly multiple = this._multiple.asReadonly();

  /**
   * Emits synchronously when `multiple` changes to a different value. Values compare as in an
   *  `InternSet`, so a new Date with the same time is not a change. Marks that draw the datums
   *  of one chart redraw on it.
   */
  readonly multipleChanged$: Observable<void> =
    this.multipleChanged.asObservable();

  /**
   * A synchronous view of `scales`, for marks and axes that must draw on each update.
   *  Emits on subscription once scales exist, then on every update, including one that
   *  changes nothing. Use `scales` for anything whose rendering depends only on the
   *  current state.
   *
   * An effect on `scales` is not equivalent, because it would coalesce updates made in
   *  one change detection pass. When a chart's size and its marks' config change together
   *  there are two: one with `useTransition: false` for the new ranges, then one with
   *  `useTransition: true` for the new data. Each needs its own draw.
   */
  readonly scales$: Observable<XyChartScales> = this.stateChanged.pipe(
    map(() => untracked(this.scales)),
    filter((scales) => !!scales)
  );

  /**
   * Merges the given scales into the current ones. Each entry that the update leaves out keeps
   *  its current value, so an update without `kinds` keeps the kinds already set. An update
   *  that replaces a scale with one of another kind must also set `kinds`.
   */
  /** Sets the chart's `[multiple]`. Called by the chart component. */
  setMultiple(multiple: DataValue | undefined): void {
    if (isSameChartMultiple(untracked(this._multiple), multiple)) {
      return;
    }
    this._multiple.set(multiple);
    this.multipleChanged.next();
  }

  updateScales(scales: Partial<XyChartScales>): void {
    this.ngZone.run(() => {
      // The type does not prevent a first update that leaves out an entry. Axes check for kinds.
      this._scales.update(
        (current) => ({ ...current, ...scales }) as XyChartScales
      );
      // Untracked so that an effect calling this does not depend on what subscribers read.
      untracked(() => this.stateChanged.next());
    });
  }
}

/**
 * The parts of `XyChartScalesService` that auxiliary marks read. Leaves out `updateScales`,
 *  which only primary marks call, and `setMultiple`, which only the chart calls.
 */
export type XyChartScalesReader = Omit<
  XyChartScalesService,
  'updateScales' | 'setMultiple'
>;
