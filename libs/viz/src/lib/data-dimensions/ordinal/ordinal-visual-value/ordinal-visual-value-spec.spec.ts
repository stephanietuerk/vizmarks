import { OrdinalVisualValueDimensionBuilder } from './ordinal-visual-value-builder';
import {
  OrdinalVisualValueSpec,
  resolveOrdinalVisualValue,
} from './ordinal-visual-value-spec';

const data = ['a', 'b', 'c', 'a', 'b'];

const spec: OrdinalVisualValueSpec<string, string, string> = {
  valueAccessor: (d) => d,
  formatFunction: undefined,
  domain: undefined,
  range: ['red', 'blue'],
  scale: undefined,
};

describe('resolveOrdinalVisualValue()', () => {
  it('returns one value per datum, in data order', () => {
    expect(resolveOrdinalVisualValue(spec, data, 'Color').values).toEqual(data);
  });

  it('uses the unique values of the data as the domain if the user sets no domain', () => {
    expect(resolveOrdinalVisualValue(spec, data, 'Color').domain).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it("uses the unique values of the user's domain if set", () => {
    const { domain, domainIncludes } = resolveOrdinalVisualValue(
      { ...spec, domain: ['c', 'd', 'b', 'a', 'd'] },
      data,
      'Color'
    );
    expect(domain).toEqual(['c', 'd', 'b', 'a']);
    expect(domainIncludes('a')).toBeTrue();
    expect(domainIncludes('z')).toBeFalse();
  });

  it('maps the domain to the range in order, and repeats a range that is too short', () => {
    const { domain, scale } = resolveOrdinalVisualValue(spec, data, 'Color');
    expect(domain.map(scale)).toEqual(['red', 'blue', 'red']);
  });

  it("uses the user's scale instead of the range", () => {
    const { scale } = resolveOrdinalVisualValue(
      { ...spec, scale: (value) => `${value}!` },
      data,
      'Color'
    );
    expect(scale('a')).toBe('a!');
  });

  it('throws an error that names the dimension if there is no range or scale', () => {
    expect(() =>
      resolveOrdinalVisualValue({ ...spec, range: undefined }, data, 'Color')
    ).toThrowError(
      'Color Dimension: Either a range or a scale must be provided.'
    );
  });
});

describe('OrdinalVisualValueDimensionBuilder _buildSpec()', () => {
  it('returns what the user set', () => {
    const valueAccessor = (d: string) => d;
    const scale = (d: string) => d;
    expect(
      new OrdinalVisualValueDimensionBuilder<string, string, string>()
        .valueAccessor(valueAccessor)
        .domain(['a'])
        .range(['red'])
        .scale(scale)
        ._buildSpec('Color')
    ).toEqual({
      domain: ['a'],
      formatFunction: undefined,
      range: ['red'],
      scale,
      valueAccessor,
    });
  });
  it('throws if there is no range or scale', () => {
    const builder = new OrdinalVisualValueDimensionBuilder<
      string,
      string,
      string
    >(null);
    expect(() => builder._buildSpec('Color')).toThrowError(
      /^Color Dimension: Either a range or a scale/
    );
  });
});
