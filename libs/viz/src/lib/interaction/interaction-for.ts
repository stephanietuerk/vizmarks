import { GeoJsonProperties, Geometry } from 'geojson';
import { BarsInteraction } from '../bars/bars-interaction';
import { BarsConfig } from '../bars/config/bars-config';
import { DataValue } from '../core/types/values';
import { DotsConfig } from '../dots/config/dots-config';
import { DotsInteraction } from '../dots/dots-interaction';
import { GeographiesConfig } from '../geographies/config/geographies-config';
import { GeographiesInteraction } from '../geographies/geographies-interaction';
import { LinesConfig } from '../lines/config/lines-config';
import { LinesInteraction } from '../lines/lines-interaction';
import { StackedAreaConfig } from '../stacked-area/config/stacked-area-config';
import { StackedAreaInteraction } from '../stacked-area/stacked-area-interaction';

/* eslint-disable @typescript-eslint/no-unused-vars -- An unused `infer` matches every type argument, which the constraint of the type parameter does not. */
/**
 * The type of the interactions that a marks component reports, found from the type of its config.
 *  Null and undefined are ignored, so the type of a config that may be missing can be used.
 *
 * Has one member for each type of config. A config that is not listed gives `never`.
 *  `BarsConfig` includes the configs of grouped bars and stacked bars.
 */
export type InteractionFor<TConfig> =
  TConfig extends BarsConfig<infer Datum, infer TOrdinalValue extends DataValue>
    ? BarsInteraction<Datum, TOrdinalValue>
    : TConfig extends DotsConfig<
          infer Datum,
          infer _XOrdinalDomain extends DataValue,
          infer _YOrdinalDomain extends DataValue
        >
      ? DotsInteraction<Datum>
      : TConfig extends LinesConfig<infer Datum>
        ? LinesInteraction<Datum>
        : TConfig extends StackedAreaConfig<
              infer Datum,
              infer TCategoricalValue extends DataValue
            >
          ? StackedAreaInteraction<Datum, TCategoricalValue>
          : TConfig extends GeographiesConfig<
                infer Datum,
                infer TProperties extends GeoJsonProperties,
                infer TGeometry extends Geometry
              >
            ? GeographiesInteraction<Datum, TProperties, TGeometry>
            : never;
/* eslint-enable @typescript-eslint/no-unused-vars */
