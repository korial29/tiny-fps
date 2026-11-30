import { describe, expect, it } from 'vitest';
import { bar } from './kit';

const span = (o: number[], axis: number) => {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = axis; i < o.length; i += 10) {
    lo = Math.min(lo, o[i]);
    hi = Math.max(hi, o[i]);
  }
  return hi - lo;
};

describe('bar', () => {
  it('gives a plumb bar its radius across x and z, not a line', () => {
    const o: number[] = [];
    bar(o, [1, 0, 2], [1, 1, 2], 0.05, [0.5, 0.5, 0.5]);
    expect(span(o, 0)).toBeGreaterThan(0.09);
    expect(span(o, 2)).toBeGreaterThan(0.09);
    expect(span(o, 1)).toBeCloseTo(1, 5);
  });
});
