import { schemeTableau10 } from 'd3';
import { CategoricalVisualValueDimensionBuilder } from './categorical-visual-value-builder';
import {
  CategoricalVisualValueSpec,
  resolveCategoricalVisualValue,
} from './categorical-visual-value-spec';

const data = ['a', 'b', 'c', 'a', 'b'];

const spec: CategoricalVisualValueSpec<string, string, string> = {
  kind: 'categorical',
  valueAccessor: (d) => d,
  formatFunction: undefined,
  domain: undefined,
  range: ['red', 'blue'],
  scale: undefined,
};

describe('resolveCategoricalVisualValue()', () => {
  it("sets kind to 'categorical'", () => {
    expect(resolveCategoricalVisualValue(spec, data, 'Color').kind).toBe(
      'categorical'
    );
  });

  it('returns one value per datum, in data order', () => {
    expect(resolveCategoricalVisualValue(spec, data, 'Color').values).toEqual(
      data
    );
  });

  it('uses the unique values of the data as the domain if the user sets no domain', () => {
    expect(resolveCategoricalVisualValue(spec, data, 'Color').domain).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it("uses the unique values of the user's domain if set", () => {
    const { domain, domainIncludes } = resolveCategoricalVisualValue(
      { ...spec, domain: ['c', 'd', 'b', 'a', 'd'] },
      data,
      'Color'
    );
    expect(domain).toEqual(['c', 'd', 'b', 'a']);
    expect(domainIncludes('a')).toBeTrue();
    expect(domainIncludes('z')).toBeFalse();
  });

  it('maps the domain to the range in order, and repeats a range that is too short', () => {
    const { domain, scale } = resolveCategoricalVisualValue(
      spec,
      data,
      'Color'
    );
    expect(domain.map(scale)).toEqual(['red', 'blue', 'red']);
  });

  it("uses the user's scale instead of the range", () => {
    const { scale } = resolveCategoricalVisualValue(
      { ...spec, scale: (value) => `${value}!` },
      data,
      'Color'
    );
    expect(scale('a')).toBe('a!');
  });

  it('throws an error that names the dimension if there is no range or scale', () => {
    expect(() =>
      resolveCategoricalVisualValue(
        { ...spec, range: undefined },
        data,
        'Color'
      )
    ).toThrowError(
      'Color Dimension: Either a range or a scale must be provided.'
    );
  });
});

describe('CategoricalVisualValueDimensionBuilder _build()', () => {
  it('returns what the user set', () => {
    const valueAccessor = (d: string) => d;
    const scale = (d: string) => d;
    expect(
      new CategoricalVisualValueDimensionBuilder<string, string, string>()
        .valueAccessor(valueAccessor)
        .domain(['a'])
        .range(['red'])
        .scale(scale)
        ._build('Color')
    ).toEqual({
      kind: 'categorical',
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
    let builder: CategoricalVisualValueDimensionBuilder<string, string, string>;

    beforeEach(() => {
      builder = new CategoricalVisualValueDimensionBuilder();
    });

    it('are used if the user has set no accessor and no range', () => {
      const result = builder._build('Color', defaults);
      expect(result.valueAccessor).toBe(valueAccessor);
      expect(result.range).toEqual(['black']);
    });
    it('are used if the user has unset the range', () => {
      builder.range(['red']).range(null);
      expect(builder._build('Color', defaults).range).toEqual(['black']);
    });
    it('are not used if the user has set an accessor and a range', () => {
      const userAccessor = (d: string) => d;
      builder.valueAccessor(userAccessor).range(['red']);
      const result = builder._build('Color', defaults);
      expect(result.valueAccessor).toBe(userAccessor);
      expect(result.range).toEqual(['red']);
    });
    it('are not used if the user has set the range to schemeTableau10', () => {
      const range = schemeTableau10 as string[];
      builder.range(range);
      expect(builder._build('Color', defaults).range).toBe(range);
    });
  });
  it('throws if there is no accessor from the user or the defaults', () => {
    const builder = new CategoricalVisualValueDimensionBuilder<
      string,
      string,
      string
    >();
    expect(() => builder._build('Color', { range: ['black'] })).toThrowError(
      'Color Dimension: a valueAccessor is required.'
    );
    expect(() => builder._build('Color')).toThrowError(
      'Color Dimension: a valueAccessor is required.'
    );
  });
  it('throws if there is no range or scale', () => {
    const builder = new CategoricalVisualValueDimensionBuilder<
      string,
      string,
      string
    >().valueAccessor((d) => d);
    expect(() => builder._build('Color')).toThrowError(
      /^Color Dimension: Either a range or a scale/
    );
  });
});
