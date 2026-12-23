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
  XCategoricalDomain extends DataValue,
  YCategoricalDomain extends DataValue,
>(
  spec: DotsSpec<Datum, XCategoricalDomain, YCategoricalDomain>
): DotsConfig<Datum, XCategoricalDomain, YCategoricalDomain> {
  const x = resolveChartPosition(spec.x, spec.data, {
    reverseCategoricalDomain: false,
  });
  const y = resolveChartPosition(spec.y, spec.data, {
    reverseCategoricalDomain: true,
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
function canDraw<CategoricalDomain extends DataValue>(
  dimension: ResolvedChartPosition<CategoricalDomain>,
  i: number
): boolean {
  return (
    canPosition(dimension, i) &&
    !(dimension.kind === 'quantitative' && Number.isNaN(dimension.values[i]))
  );
}
