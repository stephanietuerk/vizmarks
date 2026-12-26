import { RulesLabelsBuilder } from './labels/rules-labels-builder';
import { RulesLabels } from './labels/rules-labels';
import { VicRulesConfigBuilder } from './rules-builder';

describe('VicRulesConfigBuilder', () => {
  let builder: VicRulesConfigBuilder<number>;

  beforeEach(() => {
    builder = new VicRulesConfigBuilder<number>()
      .data([1, 2])
      .orientation('horizontal');
  });

  it('throws if there are no data', () => {
    expect(() =>
      new VicRulesConfigBuilder<number>().orientation('vertical').build()
    ).toThrowError('Data is required for the Rules component.');
  });
  it('throws if there is no orientation', () => {
    expect(() =>
      new VicRulesConfigBuilder<number>().data([1]).build()
    ).toThrowError('Orientation is required for the Rules component.');
  });
  it('sets the dimensions from the orientation', () => {
    expect(builder.build().dimensions.isHorizontal).toBe(true);
    expect(
      builder.orientation('vertical').build().dimensions.isHorizontal
    ).toBe(false);
  });
  it('has no labels unless they are set', () => {
    expect(builder.build().labels).toBeUndefined();
    expect(builder.labels().build().labels).toBeDefined();
    expect(builder.labels(null).build().labels).toBeUndefined();
  });

  describe('labels', () => {
    function getLabels(
      labels?: (labels: RulesLabelsBuilder<number>) => void
    ): RulesLabels<number> {
      const config = builder.labels(labels).build();
      if (!config.labels) throw new Error('The config has no labels.');
      return config.labels;
    }

    it('have the defaults of horizontal rules', () => {
      const { offset, position, textAnchor, value } = getLabels();
      expect([offset, position(0, 100, 1), textAnchor, value(1)]).toEqual([
        -12,
        96,
        'end',
        '1',
      ]);
    });
    it('have the defaults of vertical rules', () => {
      builder.orientation('vertical');
      const { offset, position, textAnchor } = getLabels();
      expect([offset, position(0, 100, 1), textAnchor]).toEqual([
        0,
        88,
        'middle',
      ]);
    });
    it('can have an offset of 0 on horizontal rules', () => {
      expect(getLabels((labels) => labels.offset(0)).offset).toBe(0);
    });
    it('have the color of the rules, also if it changes after a config is built', () => {
      expect(getLabels().color(1)).toBe('#cccccc');
      builder.color('red');
      expect(builder.build().labels?.color(1)).toBe('red');
    });
    it('have the color set for them, until it is unset', () => {
      expect(getLabels((labels) => labels.color('blue')).color(1)).toBe('blue');
      expect(
        getLabels((labels) => labels.color('blue').color(null)).color(1)
      ).toBe('#cccccc');
    });
  });
});
