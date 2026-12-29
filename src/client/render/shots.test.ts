import { expect, it } from 'vitest';
import { lowered } from './shots';

it('the sun of a picture comes down on its own side, still a unit vector', () => {
  const [x, y, z] = lowered([-0.2, 0.95, 0.24], 0.64);
  expect([Math.hypot(x, y, z), y]).toEqual([expect.closeTo(1), 0.64]);
  expect(z / x).toBeCloseTo(0.24 / -0.2);
  // From straight over: no side to keep, never NaN.
  expect(lowered([0, 1, 0], 0.64).every(Number.isFinite)).toBe(true);
});
