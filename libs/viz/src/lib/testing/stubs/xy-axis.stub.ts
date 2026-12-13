/* eslint-disable @typescript-eslint/no-explicit-any */
import { XyAxis } from '../../axes/base/xy-axis-base';
import { Ticks } from '../../axes/ticks/ticks';
import { DataValue } from '../../core/types/values';

export class XyAxisStub<
  T extends DataValue,
  TicksConfig extends Ticks<T>,
> extends XyAxis<T, TicksConfig> {
  getBaselineTranslate(): string | null {
    return null;
  }

  createLabel(): void {
    return;
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  setTicks(tickFormat: string | ((value: T) => string)): void {
    return;
  }
  setScale(): void {
    return;
  }
  setAxisFunction() {
    return;
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  setAxis(axisFunction: any): void {
    return;
  }
  initNumTicks(): number {
    return 10;
  }
  getAxisFunction(): any {
    return {};
  }
  setTranslate(): void {
    return;
  }
}
