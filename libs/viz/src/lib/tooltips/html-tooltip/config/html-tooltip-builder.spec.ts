import { TooltipPositionBuilder } from './position/tooltip-position-builder';
import { VicHtmlTooltipConfigBuilder } from './html-tooltip-builder';

describe('VicHtmlTooltipConfigBuilder', () => {
  let builder: VicHtmlTooltipConfigBuilder;

  beforeEach(() => {
    builder = new VicHtmlTooltipConfigBuilder();
  });

  it('has defaults', () => {
    const config = builder.build();
    expect(config.anchor).toBe('mark');
    expect(config.hasBackdrop).toBeTrue();
    expect(config.panelClass).toEqual(['vic-html-tooltip-overlay']);
    expect(config.pinOnClick).toBeFalse();
    expect(config.size.minWidth).toBeUndefined();
    expect(config.positions.map((p) => [p.overlayX, p.overlayY])).toEqual([
      ['center', 'bottom'],
      ['start', 'bottom'],
      ['end', 'bottom'],
    ]);
    config.positions.forEach((position) => {
      expect(position.offsetX).toBe(0);
      expect(position.offsetY).toBe(-2);
    });
  });

  it('sets the anchor to the pointer or to a function', () => {
    expect(builder.anchor('pointer').build().anchor).toBe('pointer');
    const anchor = () => ({ x: 1, y: 2 });
    expect(builder.anchor(anchor).build().anchor).toBe(anchor);
    expect(builder.anchor('mark').build().anchor).toBe('mark');
  });

  it('applies an offset to every default position, with y upward', () => {
    const { positions } = builder.offset({ x: 3, y: 8 }).build();
    expect(positions.map((p) => [p.offsetX, p.offsetY])).toEqual(
      positions.map(() => [3, -8])
    );
    expect(builder.offset({ x: 3 }).build().positions[0].offsetY).toBe(-2);
  });

  it('has one position if one is given, moved by the offset if there is one', () => {
    const position = new TooltipPositionBuilder()
      .fromCenter()
      .attachTopLeft()
      .offset(10, 20)
      .getPosition();
    const [first, ...others] = builder.position(position).build().positions;
    expect(others).toEqual([]);
    expect(first.overlayY).toBe('top');
    expect(first.offsetX).toBe(10);
    expect(first.offsetY).toBe(20);
    expect(builder.offset({ y: 5 }).build().positions[0].offsetY).toBe(15);
    expect(builder.position(null).build().positions.length).toBe(3);
  });

  it('adds panel classes and unsets them', () => {
    expect(builder.panelClass(['a', 'b']).build().panelClass).toEqual([
      'vic-html-tooltip-overlay',
      'a',
      'b',
    ]);
    expect(builder.panelClass(null).build().panelClass).toEqual([
      'vic-html-tooltip-overlay',
    ]);
  });

  it('sets the size and unsets it', () => {
    const config = builder.size((size) => size.maxWidth(240)).build();
    expect(config.size.maxWidth).toBe(240);
    expect(builder.size(null).build().size.maxWidth).toBeUndefined();
  });
});
