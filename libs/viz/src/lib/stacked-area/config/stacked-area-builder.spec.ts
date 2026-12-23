import { schemeTableau10 } from 'd3';
import { CategoricalVisualValueDimensionBuilder } from '../../data-dimensions/categorical/categorical-visual-value/categorical-visual-value-builder';
import { VicStackedAreaConfigBuilder } from './stacked-area-builder';

type Datum = { x: number; value: number; category: string };

function getBuilder(
  color: (
    color: CategoricalVisualValueDimensionBuilder<Datum, string, string>
  ) => void
): VicStackedAreaConfigBuilder<Datum, string> {
  return new VicStackedAreaConfigBuilder<Datum, string>()
    .data([{ x: 1, value: 2, category: 'a' }])
    .xQuantitative((x) => x.valueAccessor((d) => d.x))
    .y((y) => y.valueAccessor((d) => d.value))
    .color(color);
}

describe('VicStackedAreaConfigBuilder', () => {
  it('throws if the color dimension has no valueAccessor', () => {
    const builder = getBuilder((color) => color.range(['red']));
    expect(() => builder.getConfig()).toThrowError(
      'Stacked Area Color Dimension: a valueAccessor is required.'
    );
  });

  it('uses schemeTableau10 if the user sets no range or scale', () => {
    const config = getBuilder((color) =>
      color.valueAccessor((d) => d.category)
    ).getConfig();
    expect(config.color.scale('a')).toBe(schemeTableau10[0]);
  });
});
