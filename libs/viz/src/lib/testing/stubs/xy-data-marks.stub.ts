import { DataMarksOptions } from '../../marks/config/marks-options';
import { VicXyPrimaryMarks } from '../../marks/xy-marks/xy-primary-marks/xy-primary-marks';

export class XyPrimaryMarksStub<Datum> extends VicXyPrimaryMarks<
  Datum,
  DataMarksOptions<Datum>
> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  override setChartScalesFromRanges(useTransition: boolean): void {
    return;
  }
  protected override scalesFitConfig(): boolean {
    return true;
  }
  override drawMarks(): void {
    return;
  }
}
