import { schemeTableau10 } from 'd3';
import { OrdinalVisualValueDimensionBuilder } from './ordinal-visual-value-builder';
import {
  OrdinalVisualValueSpec,
  resolveOrdinalVisualValue,
} from './ordinal-visual-value-spec';

const data = ['a', 'b', 'c', 'a', 'b'];

const spec: OrdinalVisualValueSpec<string, string, string> = {
  kind: 'ordinal',
  valueAccessor: (d) => d,
  formatFunction: undefined,
  domain: undefined,
  range: ['red', 'blue'],
  scale: undefined,
};

describe('resolveOrdinalVisualValue()', () => {
  it("sets kind to 'ordinal'", () => {
    expect(resolveOrdinalVisualValue(spec, data, 'Color').kind).toBe('ordinal');
  });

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
      kind: 'ordinal',
      domain: ['a'],
      formatFunction: undefined,
      range: ['red'],
      scale,
      valueAccessor,
    });
  });
  describe('defaults', () => {
    const valueAccessor = () => 'default';
    const defaults = { range: ['black'], valueAccessor };
    let builder: OrdinalVisualValueDimensionBuilder<string, string, string>;

    beforeEach(() => {
      builder = new OrdinalVisualValueDimensionBuilder();
    });

    it('are used if the user has set no accessor and no range', () => {
      const result = builder._buildSpec('Color', defaults);
      expect(result.valueAccessor).toBe(valueAccessor);
      expect(result.range).toEqual(['black']);
    });
    it('are used if the user has unset the range', () => {
      builder.range(['red']).range(null);
      expect(builder._buildSpec('Color', defaults).range).toEqual(['black']);
    });
    it('are not used if the user has set an accessor and a range', () => {
      const userAccessor = (d: string) => d;
      builder.valueAccessor(userAccessor).range(['red']);
      const result = builder._buildSpec('Color', defaults);
      expect(result.valueAccessor).toBe(userAccessor);
      expect(result.range).toEqual(['red']);
    });
    it('are not used if the user has set the range to schemeTableau10', () => {
      const range = schemeTableau10 as string[];
      builder.range(range);
      expect(builder._buildSpec('Color', defaults).range).toBe(range);
    });
    it('are not used by _build', () => {
      builder._buildSpec('Color', defaults);
      const dimension = builder._build('Color');
      expect(dimension.range).toEqual([...schemeTableau10]);
      expect(dimension.valueAccessor('a')).toBe('');
    });
  });
  it('throws if there is no accessor from the user or the defaults', () => {
    const builder = new OrdinalVisualValueDimensionBuilder<
      string,
      string,
      string
    >();
    expect(() =>
      builder._buildSpec('Color', { range: ['black'] })
    ).toThrowError('Color Dimension: a valueAccessor is required.');
    expect(() => builder._buildSpec('Color')).toThrowError(
      'Color Dimension: a valueAccessor is required.'
    );
  });
  it('throws if there is no range or scale', () => {
    const builder = new OrdinalVisualValueDimensionBuilder<
      string,
      string,
      string
    >(null).valueAccessor((d) => d);
    expect(() => builder._buildSpec('Color')).toThrowError(
      /^Color Dimension: Either a range or a scale/
    );
  });
});
