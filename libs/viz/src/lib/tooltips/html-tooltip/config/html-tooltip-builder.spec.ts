import { TooltipPositionBuilder } from './position/tooltip-position-builder';
import { VicHtmlTooltipConfigBuilder } from './html-tooltip-builder';

describe('VicHtmlTooltipConfigBuilder', () => {
  let builder: VicHtmlTooltipConfigBuilder;

  beforeEach(() => {
    builder = new VicHtmlTooltipConfigBuilder();
  });

  it('has defaults', () => {
    const config = builder.getConfig();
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
    expect(builder.anchor('pointer').getConfig().anchor).toBe('pointer');
    const anchor = () => ({ x: 1, y: 2 });
    expect(builder.anchor(anchor).getConfig().anchor).toBe(anchor);
    expect(builder.anchor('mark').getConfig().anchor).toBe('mark');
  });

  it('applies an offset to every default position, with y upward', () => {
    const { positions } = builder.offset({ x: 3, y: 8 }).getConfig();
    expect(positions.map((p) => [p.offsetX, p.offsetY])).toEqual(
      positions.map(() => [3, -8])
    );
    expect(builder.offset({ x: 3 }).getConfig().positions[0].offsetY).toBe(-2);
  });

  it('has one position if one is given, moved by the offset if there is one', () => {
    const position = new TooltipPositionBuilder()
      .fromCenter()
      .attachTopLeft()
      .offset(10, 20)
      .getPosition();
    const [first, ...others] = builder.position(position).getConfig().positions;
    expect(others).toEqual([]);
    expect(first.overlayY).toBe('top');
    expect(first.offsetX).toBe(10);
    expect(first.offsetY).toBe(20);
    expect(builder.offset({ y: 5 }).getConfig().positions[0].offsetY).toBe(15);
    expect(builder.position(null).getConfig().positions.length).toBe(3);
  });

  it('adds panel classes and unsets them', () => {
    expect(builder.panelClass(['a', 'b']).getConfig().panelClass).toEqual([
      'vic-html-tooltip-overlay',
      'a',
      'b',
    ]);
    expect(builder.panelClass(null).getConfig().panelClass).toEqual([
      'vic-html-tooltip-overlay',
    ]);
  });

  it('sets the size and unsets it', () => {
    const config = builder.size((size) => size.maxWidth(240)).getConfig();
    expect(config.size.maxWidth).toBe(240);
    expect(builder.size(null).getConfig().size.maxWidth).toBeUndefined();
  });
});
