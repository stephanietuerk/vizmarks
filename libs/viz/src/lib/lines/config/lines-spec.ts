import { CurveFactory } from 'd3';
import { ContinuousChartPositionSpec } from '../../data-dimensions/chart-position';
import { DataValue } from '../../core/types/values';
import { OrdinalChartMultipleSpec } from '../../data-dimensions/ordinal/ordinal-chart-multiple/ordinal-chart-multiple-spec';
import { QuantitativeChartPositionSpec } from '../../data-dimensions/continuous/quantitative-chart-position/quantitative-chart-position-spec';
import { PointMarkers } from '../../point-markers/point-markers';
import { AreaFills } from './area-fills/area-fills';
import { LinesStrokeSpec } from './stroke/lines-stroke';

/** What the user asked for, as made by a lines config builder. Never changed after it is made. */
export interface LinesSpec<Datum> {
  readonly marksClass: string;
  readonly mixBlendMode: string;
  readonly data: readonly Datum[];
  readonly datumClass: (d: Datum, i: number) => string;
  readonly curve: CurveFactory;
  readonly labelLines: boolean;
  readonly lineLabelsFormat: (category: string) => string;
  readonly pointerDetectionRadius: number;
  readonly areaFills: AreaFills<Datum> | undefined;
  readonly pointMarkers: PointMarkers<Datum> | undefined;
  readonly stroke: LinesStrokeSpec<Datum>;
  readonly x: ContinuousChartPositionSpec<Datum>;
  readonly y: QuantitativeChartPositionSpec<Datum>;
  /** The dimension that assigns each datum to one chart of a set, or undefined for one chart. */
  readonly multiples: OrdinalChartMultipleSpec<Datum, DataValue> | undefined;
}
