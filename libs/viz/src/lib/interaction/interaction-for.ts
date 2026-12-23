import { BarsInteraction } from '../bars/bars-interaction';
import { BarsConfig } from '../bars/config/bars-config';
import { DataValue } from '../core/types/values';

/**
 * The type of the interactions that a mark reports, found from the type of the mark's config.
 *  Null and undefined are ignored, so the type of a config that may be missing can be used.
 *
 * Has one member for each type of config. A config that is not listed gives `never`.
 *  `BarsConfig` includes the configs of grouped bars and stacked bars.
 */
export type InteractionFor<TConfig> =
  TConfig extends BarsConfig<infer Datum, infer TOrdinalValue extends DataValue>
    ? BarsInteraction<Datum, TOrdinalValue>
    : never;
