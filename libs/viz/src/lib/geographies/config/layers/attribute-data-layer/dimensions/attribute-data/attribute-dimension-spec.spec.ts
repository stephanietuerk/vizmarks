import { BinStrategy } from '../attribute-data-bin-enums';
import { CategoricalBinsBuilder } from '../categorical-bins/categorical-bins-builder';
import { CustomBreaksBinsAttributeDataDimensionBuilder } from '../custom-breaks/custom-breaks-bins-builder';
import { EqualFrequenciesAttributeDataDimensionBuilder } from '../equal-frequencies-bins/equal-frequencies-bins-builder';
import { EqualValueRangesBinsBuilder } from '../equal-value-ranges-bins/equal-value-ranges-bins-builder';
import { NoBinsAttributeDataDimensionBuilder } from '../no-bins/no-bins-builder';
import {
  AttributeDimensionSpec,
  resolveAttributeDimension,
} from './attribute-dimension-spec';

interface Datum {
  category: string;
  value: number;
}

const data: Datum[] = [
  { category: 'a', value: 0 },
  { category: 'b', value: 9 },
];

function resolve(spec: AttributeDimensionSpec<Datum>) {
  return resolveAttributeDimension(spec, data);
}

describe('resolveAttributeDimension()', () => {
  it('resolves categorical bins', () => {
    const dimension = resolve(
      new CategoricalBinsBuilder<Datum>()
        .valueAccessor((d) => d.category)
        ._buildSpec()
    );
    expect(dimension.binType).toBe(BinStrategy.categorical);
    expect(dimension.values).toEqual(['a', 'b']);
  });
  it('resolves no bins', () => {
    const dimension = resolve(
      new NoBinsAttributeDataDimensionBuilder<Datum>()
        .valueAccessor((d) => d.value)
        ._buildSpec()
    );
    expect(dimension.binType).toBe(BinStrategy.none);
    expect(dimension.values).toEqual([0, 9]);
  });
  it('resolves equal value ranges bins', () => {
    const dimension = resolve(
      new EqualValueRangesBinsBuilder<Datum>()
        .valueAccessor((d) => d.value)
        ._buildSpec()
    );
    expect(dimension.binType).toBe(BinStrategy.equalValueRanges);
    expect(dimension.values).toEqual([0, 9]);
  });
  it('resolves equal frequencies bins', () => {
    const dimension = resolve(
      new EqualFrequenciesAttributeDataDimensionBuilder<Datum>()
        .valueAccessor((d) => d.value)
        ._buildSpec()
    );
    expect(dimension.binType).toBe(BinStrategy.equalFrequencies);
    expect(dimension.values).toEqual([0, 9]);
  });
  it('resolves custom breaks bins', () => {
    const dimension = resolve(
      new CustomBreaksBinsAttributeDataDimensionBuilder<Datum>()
        .valueAccessor((d) => d.value)
        .breakValues([0, 5, 10])
        ._buildSpec()
    );
    expect(dimension.binType).toBe(BinStrategy.customBreaks);
    expect(dimension.values).toEqual([0, 9]);
  });
});
