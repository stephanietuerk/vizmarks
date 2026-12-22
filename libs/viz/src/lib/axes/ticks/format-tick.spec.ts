import { formatTick } from './format-tick';

describe('formatTick', () => {
  it('calls a format function with the tick', () => {
    expect(formatTick('north', (d) => d.toUpperCase())).toBe('NORTH');
    expect(
      formatTick(new Date(Date.UTC(2020, 0, 1)), (d) =>
        String(d.getUTCFullYear())
      )
    ).toBe('2020');
  });

  it('formats a number with a number format', () => {
    expect(formatTick(1234.5, ',.0f')).toBe('1,235');
    expect(formatTick(0.25, '.0%')).toBe('25%');
  });

  it('formats a date with a date format, in UTC', () => {
    expect(formatTick(new Date(Date.UTC(2020, 11, 31, 23)), '%Y-%m-%d')).toBe(
      '2020-12-31'
    );
  });

  it('formats a string that is a number with a number format', () => {
    expect(formatTick('1234.5', ',.0f')).toBe('1,235');
  });

  it('shows a string that is not a number as it is, if the format is a number format', () => {
    expect(formatTick('North', ',.0f')).toBe('North');
  });
});
