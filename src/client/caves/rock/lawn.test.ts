import { expect, it } from 'vitest';
import { LAWN } from './data';
import { lawnOf } from './lawn';

it('lays grass on a round of its own floor alone, rounds that touch as one', () => {
  const lawns = [
    { at: [0, 9, 0], r: 5 },
    { at: [6, 9, 0], r: 5 },
  ] as const;
  const at = (x: number, y = 9) => lawnOf([x, y, 0], lawns as never);
  expect(at(0)).toBe(1);
  expect(at(3)).toBeGreaterThan(0.5);
  expect(at(-5)).toBeCloseTo(0.5);
  expect(at(-5 - LAWN.edge)).toBeCloseTo(0);
  expect(at(0, 14)).toBe(0);
  expect(lawnOf([0, 9, 0], [])).toBe(0);
});
