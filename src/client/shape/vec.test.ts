import { describe, expect, it } from 'vitest';
import { blend, pow } from './vec';

describe('blend', () => {
  it('moves each number the share t of the way, as a + (b - a) t', () => {
    expect(blend([0, 10, -4], [2, 20, 4], 0.5)).toEqual([1, 15, 0]);
    expect(blend([1, 2], [5, 6], 0)).toEqual([1, 2]);
    expect(blend([1, 2], [5, 6], 1)).toEqual([5, 6]);
    expect(blend([0.1], [0.7], 0.3)).toEqual([0.1 + (0.7 - 0.1) * 0.3]);
  });
});

describe('pow', () => {
  it('keeps the sign of its base: sign(v) |v|^e', () => {
    expect(pow(-4, 0.5)).toBe(-2);
    expect(pow(9, 0.5)).toBe(3);
    expect(pow(0, 0.5)).toBe(0);
    expect(pow(-0.3, 1)).toBe(-0.3);
  });
});
