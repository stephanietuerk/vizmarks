import { getBandSlots } from './band-slots';

describe('getBandSlots()', () => {
  it('gives simple and stacked bars the whole band', () => {
    [
      getBandSlots({ kind: 'simple' }, 100, true),
      getBandSlots({ kind: 'stacked', series: [] }, 100, false),
    ].forEach((slots) => {
      expect(slots.size).toBe(100);
      expect(slots.offset('a')).toBe(0);
    });
  });

  describe('grouped bars', () => {
    const layout = {
      kind: 'grouped',
      groups: ['a', 'b'],
      intraGroupPadding: 0,
    } as const;

    it('divides the band between the groups, from left to right if bars are vertical', () => {
      const slots = getBandSlots(layout, 100, false);
      expect(slots.size).toBe(50);
      expect(slots.offset('a')).toBe(0);
      expect(slots.offset('b')).toBe(50);
    });
    it('orders the groups from bottom to top if bars are horizontal', () => {
      const slots = getBandSlots(layout, 100, true);
      expect(slots.size).toBe(50);
      expect(slots.offset('a')).toBe(50);
      expect(slots.offset('b')).toBe(0);
    });
    it('puts the padding between and around the groups', () => {
      const slots = getBandSlots(
        { ...layout, intraGroupPadding: 0.5 },
        100,
        false
      );
      expect(slots.size).toBe(20);
      expect(slots.offset('a')).toBe(20);
      expect(slots.offset('b')).toBe(60);
    });
    it('throws if a category is not one of the groups', () => {
      expect(() => getBandSlots(layout, 100, false).offset('z')).toThrowError(
        /^Grouped Bars: .* no position for "z"/
      );
    });
  });
});
