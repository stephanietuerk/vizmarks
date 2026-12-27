import { DataValue } from '../../../core/types/values';
import {
  getIsInChart,
  getIsInSomeChart,
  isSameChartMultiple,
  reportChartMultipleMistakes,
} from './chart-multiple-datums';
import {
  OrdinalChartMultipleSpec,
  resolveOrdinalChartMultiple,
} from './ordinal-chart-multiple-spec';

type Datum = { field: string };

const data: Datum[] = [{ field: 'a' }, { field: 'b' }, { field: 'a' }];

function getSpec(
  domain?: string[]
): OrdinalChartMultipleSpec<Datum, DataValue> {
  return { kind: 'ordinal', valueAccessor: (d) => d.field, domain };
}

function indicesWhere(predicate: (i: number) => boolean): number[] {
  return data.map((_, i) => i).filter(predicate);
}

describe('getIsInChart()', () => {
  const multiples = resolveOrdinalChartMultiple(getSpec(), data);

  it('is true for the datums whose value is the chart value', () => {
    expect(indicesWhere(getIsInChart(multiples, 'a'))).toEqual([0, 2]);
    expect(indicesWhere(getIsInChart(multiples, 'b'))).toEqual([1]);
  });

  it('is true for every datum with no multiples dimension, whatever the chart value', () => {
    expect(indicesWhere(getIsInChart(undefined, 'a'))).toEqual([0, 1, 2]);
    expect(indicesWhere(getIsInChart(undefined, undefined))).toEqual([0, 1, 2]);
  });

  it('is false for every datum in a chart with no value', () => {
    expect(indicesWhere(getIsInChart(multiples, undefined))).toEqual([]);
  });

  it('is false for every datum if the chart value is not in the domain', () => {
    const restricted = resolveOrdinalChartMultiple(getSpec(['b']), data);
    expect(indicesWhere(getIsInChart(restricted, 'a'))).toEqual([]);
    expect(indicesWhere(getIsInChart(restricted, 'b'))).toEqual([1]);
  });
});

describe('getIsInSomeChart()', () => {
  it('is undefined with no multiples dimension or no user-set multiples domain', () => {
    expect(getIsInSomeChart(undefined, undefined)).toBeUndefined();
    expect(
      getIsInSomeChart(getSpec(), resolveOrdinalChartMultiple(getSpec(), data))
    ).toBeUndefined();
  });

  it('is true for the datums whose value is in a user-set multiples domain', () => {
    const spec = getSpec(['b']);
    const isInSomeChart = getIsInSomeChart(
      spec,
      resolveOrdinalChartMultiple(spec, data)
    );
    expect(indicesWhere(isInSomeChart ?? (() => true))).toEqual([1]);
  });
});

describe('isSameChartMultiple()', () => {
  it('compares Dates by time', () => {
    expect(isSameChartMultiple(new Date(1), new Date(1))).toBeTrue();
    expect(isSameChartMultiple(new Date(1), new Date(2))).toBeFalse();
  });

  it('compares other values by identity', () => {
    expect(isSameChartMultiple('a', 'a')).toBeTrue();
    expect(isSameChartMultiple('a', undefined)).toBeFalse();
    expect(isSameChartMultiple(undefined, undefined)).toBeTrue();
    expect(isSameChartMultiple(1, '1')).toBeFalse();
  });
});

describe('reportChartMultipleMistakes()', () => {
  const multiples = resolveOrdinalChartMultiple(getSpec(), data);
  let error: jasmine.Spy;
  let warn: jasmine.Spy;

  beforeEach(() => {
    error = spyOn(console, 'error');
    warn = spyOn(console, 'warn');
  });

  it('logs an error that names the fix for a chart with no value', () => {
    reportChartMultipleMistakes('LinesComponent', multiples, undefined);
    expect(error).toHaveBeenCalledOnceWith(
      jasmine.stringMatching(
        /^\[LinesComponent\] The config has a `multiples` dimension, but its chart has no `\[multiple\]`.*\[multiple\]="value"/
      )
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns for a chart value that is not in the domain', () => {
    reportChartMultipleMistakes('BarsComponent', multiples, 'z');
    expect(warn).toHaveBeenCalledOnceWith(
      jasmine.stringMatching(
        /^\[BarsComponent\].*value, z, is not in the domain/
      )
    );
    expect(error).not.toHaveBeenCalled();
  });

  it('logs nothing for a value in the domain, or for a config with no multiples dimension', () => {
    reportChartMultipleMistakes('LinesComponent', multiples, 'a');
    reportChartMultipleMistakes('LinesComponent', undefined, undefined);
    reportChartMultipleMistakes('LinesComponent', undefined, 'z');
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});
