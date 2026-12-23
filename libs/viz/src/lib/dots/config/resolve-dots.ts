import { DataValue } from '../../core/types/values';
import {
  canPosition,
  resolveChartPosition,
  ResolvedChartPosition,
} from '../../data-dimensions/chart-position';
import { resolveVisualValue } from '../../data-dimensions/visual-value';
import { DotsConfig } from './dots-config';
import { DotsSpec } from './dots-spec';

export function resolveDots<
  Datum,
  XOrdinalDomain extends DataValue,
  YOrdinalDomain extends DataValue,
>(
  spec: DotsSpec<Datum, XOrdinalDomain, YOrdinalDomain>
): DotsConfig<Datum, XOrdinalDomain, YOrdinalDomain> {
  const x = resolveChartPosition(spec.x, spec.data, {
    reverseOrdinalDomain: false,
  });
  const y = resolveChartPosition(spec.y, spec.data, {
    reverseOrdinalDomain: true,
  });
  return {
    spec,
    x,
    y,
    fill: resolveVisualValue(spec.fill, spec.data, 'Dots Fill'),
    radius: resolveVisualValue(spec.radius, spec.data, 'Dots Radius'),
    valueIndices: spec.data
      .map((_, i) => i)
      .filter((i) => canDraw(x, i) && canDraw(y, i)),
  };
}

/** `canPosition` accepts NaN, as it is of type number, but a continuous scale has no position for it. */
function canDraw<OrdinalDomain extends DataValue>(
  dimension: ResolvedChartPosition<OrdinalDomain>,
  i: number
): boolean {
  return (
    canPosition(dimension, i) &&
    !(dimension.kind === 'quantitative' && Number.isNaN(dimension.values[i]))
  );
}
