import { Injectable } from '@angular/core';
import { safeAssign } from 'vizmarks-app-kit';
import { Series, stackOffsetDiverging, stackOrderNone } from 'd3';
import { BarsBaseConfigBuilder } from '../../bars/config/bars-builder';
import { StackedBarsLayoutSpec } from '../../bars/config/bars-spec';
import { DataValue } from '../../core/types/values';
import { resolveStackedBars } from './resolve-stacked-bars';
import { StackedBarsConfig } from './stacked-bars-config';

const DEFAULT = {
  _stackOrder: stackOrderNone,
  _stackOffset: stackOffsetDiverging,
};

/**
 * Builds a configuration object for a StackedBarsComponent.
 *
 * Must be added to a providers array in or above the component that consumes it if it is injected via the constructor. (e.g. `providers: [VicStackedBarsBuilder]` in the component decorator)
 *
 * The first generic parameter, Datum, is the type of the data that will be used to create the stacked bars.
 *
 * The second generic parameter, TCategoricalValue, is the type of the categorical data that will be used to position the bars.
 */
@Injectable()
export class VicStackedBarsConfigBuilder<
  Datum,
  TCategoricalValue extends DataValue,
> extends BarsBaseConfigBuilder<Datum, TCategoricalValue> {
  private _stackOffset: StackedBarsLayoutSpec['offset'];
  private _stackOrder: StackedBarsLayoutSpec['order'];

  constructor() {
    super();
    safeAssign(this, DEFAULT);
  }

  stackOffset(stackOffset: null): this;
  stackOffset(
    stackOffset: (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      series: Series<any, any>[],
      order: Iterable<number>
    ) => void
  ): this;
  stackOffset(
    stackOffset:
      | ((
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          series: Series<any, any>[],
          order: Iterable<number>
        ) => void)
      | null
  ): this {
    if (stackOffset === null) {
      this._stackOffset = DEFAULT._stackOffset;
      return this;
    }
    this._stackOffset = stackOffset;
    return this;
  }

  stackOrder(stackOrder: null): this;
  stackOrder(
    stackOrder:
      ((series: Series<Datum, TCategoricalValue>) => Iterable<number>) | null
  ): this;
  stackOrder(
    stackOrder:
      | ((
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          series: Series<any, any>
        ) => Iterable<number>)
      | null
  ): this {
    if (stackOrder === null) {
      this._stackOrder = DEFAULT._stackOrder;
      return this;
    }
    this._stackOrder = stackOrder;
    return this;
  }

  getConfig(): StackedBarsConfig<Datum, TCategoricalValue> {
    this.validateBuilder('Stacked Bars');
    return resolveStackedBars({
      ...this.buildSharedSpec(),
      marksClass: 'vic-stacked-bars',
      backgrounds: undefined,
      labels: undefined,
      layout: {
        kind: 'stacked',
        offset: this._stackOffset,
        order: this._stackOrder,
      },
    });
  }
}
