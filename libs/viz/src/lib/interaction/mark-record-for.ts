import { GeoJsonProperties, Geometry } from 'geojson';
import { BarRecord } from '../bars/bar-record';
import { BarsConfig } from '../bars/config/bars-config';
import { DataValue } from '../core/types/values';
import { DotsConfig } from '../dots/config/dots-config';
import { DotRecord } from '../dots/dot-record';
import { GeographiesConfig } from '../geographies/config/geographies-config';
import { GeographyRecord } from '../geographies/geography-record';
import { LinesConfig } from '../lines/config/lines-config';
import { LinePointRecord } from '../lines/line-point-record';
import { StackedAreaConfig } from '../stacked-area/config/stacked-area-config';
import { StackedAreaSliceRecord } from '../stacked-area/stacked-area-slice-record';

/* eslint-disable @typescript-eslint/no-unused-vars -- An unused `infer` matches every type argument, which the constraint of the type parameter does not. */
/**
 * The type of the mark records that a marks component provides, found from the type of its config.
 *  Null and undefined are ignored, so the type of a config that may be missing can be used.
 *
 * Has one member for each type of config. A config that is not listed gives `never`.
 *  `BarsConfig` includes the configs of grouped bars and stacked bars.
 */
export type MarkRecordFor<TConfig> =
  TConfig extends BarsConfig<infer Datum, infer TOrdinalValue extends DataValue>
    ? BarRecord<Datum, TOrdinalValue>
    : TConfig extends DotsConfig<
          infer Datum,
          infer _XOrdinalDomain extends DataValue,
          infer _YOrdinalDomain extends DataValue
        >
      ? DotRecord<Datum>
      : TConfig extends LinesConfig<infer Datum>
        ? LinePointRecord<Datum>
        : TConfig extends StackedAreaConfig<
              infer Datum,
              infer TCategoricalValue extends DataValue
            >
          ? StackedAreaSliceRecord<Datum, TCategoricalValue>
          : TConfig extends GeographiesConfig<
                infer Datum,
                infer TProperties extends GeoJsonProperties,
                infer TGeometry extends Geometry
              >
            ? GeographyRecord<Datum, TProperties, TGeometry>
            : never;
/* eslint-enable @typescript-eslint/no-unused-vars */
