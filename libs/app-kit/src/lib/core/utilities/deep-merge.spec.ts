import { deepMerge } from './deep-merge';

describe('deepMerge', () => {
  it('should merge two objects without the source overwriting undefined properties on the target', () => {
    const target = {
      a: 1,
      b: 2,
      c: {
        d: 3,
        e: 4,
      },
    };
    const source = {
      b: 5,
      c: {
        e: 6,
      },
    };
    const result = deepMerge(target, source);
    expect(result).toEqual({
      a: 1,
      b: 5,
      c: {
        d: 3,
        e: 6,
      },
    });
  });

  it('should use an object from the source if the target has the key but no value', () => {
    const target: { options: { a: number } | undefined } = {
      options: undefined,
    };
    expect(deepMerge(target, { options: { a: 1 } })).toEqual({
      options: { a: 1 },
    });
  });

  it('should not change the target', () => {
    const target = { a: { b: 1 } };
    deepMerge(target, { a: { b: 2 } });
    expect(target).toEqual({ a: { b: 1 } });
  });
});
