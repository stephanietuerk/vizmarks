import { ChartDatumsCache } from './chart-datums-cache';

describe('ChartDatumsCache', () => {
  it('computes the result for a config and a value once', () => {
    const cache = new ChartDatumsCache<number[]>();
    const config = {};
    const compute = jasmine.createSpy('compute').and.callFake(() => [1]);
    const first = cache.get(config, undefined, compute);
    expect(cache.get(config, undefined, compute)).toBe(first);
    expect(compute).toHaveBeenCalledTimes(1);
  });

  it('computes a result for each config and for each value', () => {
    const cache = new ChartDatumsCache<string>();
    const config = {};
    const otherConfig = {};
    expect(cache.get(config, 'a', () => 'config a')).toBe('config a');
    expect(cache.get(config, 'b', () => 'config b')).toBe('config b');
    expect(cache.get(otherConfig, 'a', () => 'other a')).toBe('other a');
    expect(cache.get(config, 'a', () => 'again')).toBe('config a');
  });

  it('treats dates with the same time as one value', () => {
    const cache = new ChartDatumsCache<string>();
    const config = {};
    cache.get(config, new Date(Date.UTC(2020, 0, 1)), () => '2020');
    expect(
      cache.get(config, new Date(Date.UTC(2020, 0, 1)), () => 'again')
    ).toBe('2020');
  });
});
