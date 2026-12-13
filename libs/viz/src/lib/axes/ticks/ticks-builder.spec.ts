import { QuantitativeTicksBuilder, TicksBuilder } from './ticks-builder';

describe('TicksBuilder', () => {
  let builder: TicksBuilder<string>;

  beforeEach(() => {
    builder = new TicksBuilder<string>({});
  });

  it('applies the default label stroke if no label stroke method is called', () => {
    const ticks = builder._build('x');
    expect(ticks.labelsStroke).toBe('none');
    expect(ticks.labelsStrokeOpacity).toBe(1);
    expect(ticks.labelsStrokeWidth).toBe(3);
  });

  it('restores the default label stroke if the methods are called with null', () => {
    const ticks = builder
      .labelsStroke('white')
      .labelsStrokeOpacity(0.5)
      .labelsStrokeWidth(7)
      .labelsStroke(null)
      .labelsStrokeOpacity(null)
      .labelsStrokeWidth(null)
      ._build('x');
    expect(ticks.labelsStroke).toBe('none');
    expect(ticks.labelsStrokeOpacity).toBe(1);
    expect(ticks.labelsStrokeWidth).toBe(3);
  });
});

describe('QuantitativeTicksBuilder', () => {
  it('restores the default spacing if spacing is called with null', () => {
    const ticks = new QuantitativeTicksBuilder<number>({})
      .spacing(100)
      .spacing(null)
      ._build('x');
    expect(ticks.spacing).toBe(40);
  });
});
