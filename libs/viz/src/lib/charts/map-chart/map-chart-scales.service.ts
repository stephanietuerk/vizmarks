import { Injectable, NgZone, inject, signal, untracked } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { ResolvedAttributeDimension } from '../../geographies/config/layers/attribute-data-layer/dimensions/attribute-data/attribute-dimension-spec';

export interface MapChartAttributeProperties {
  /** Narrow on its `binType` to read a scale of number values or of categories from it. */
  config: ResolvedAttributeDimension | undefined;
  /** The scale of `config`. */
  scale: ResolvedAttributeDimension['scale'] | undefined;
}

/**
 * Controls the attribute data scale and config shared by a map chart and any content
 *  projected into it.
 *
 * Provided at the chart component level. Both properties are undefined until the first
 *  update.
 */
@Injectable()
export class MapChartScalesService<
  // Kept so that code that gives the service a type argument compiles, though nothing reads it.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  Datum = unknown,
> {
  private readonly ngZone = inject(NgZone);

  private readonly _attributeProperties = signal<MapChartAttributeProperties>({
    config: undefined,
    scale: undefined,
  });

  /** Emits after every write to `_attributeProperties`, and immediately to new subscribers. */
  private readonly stateChanged = new BehaviorSubject<void>(undefined);

  readonly attributeProperties = this._attributeProperties.asReadonly();

  /**
   * A synchronous view of `attributeProperties`, for marks that must draw on each update.
   *  Emits on subscription, then on every update, including one that changes nothing. Use
   *  `attributeProperties` for anything whose rendering depends only on the current state.
   *
   * An effect on `attributeProperties` is not equivalent: it would draw during the next
   *  change detection pass rather than during the update, and once for several updates.
   */
  readonly attributeProperties$: Observable<MapChartAttributeProperties> =
    this.stateChanged.pipe(map(() => untracked(this.attributeProperties)));

  updateAttributeProperties(properties: MapChartAttributeProperties): void {
    this.ngZone.run(() => {
      this._attributeProperties.set({
        config: properties.config,
        scale: properties.scale,
      });
      // Untracked so that an effect calling this does not depend on what subscribers read.
      untracked(() => this.stateChanged.next());
    });
  }
}

/**
 * The parts of `MapChartScalesService` that auxiliary marks read. Leaves out
 *  `updateAttributeProperties`, which only primary marks call.
 */
export type MapChartScalesReader = Omit<
  MapChartScalesService,
  'updateAttributeProperties'
>;
