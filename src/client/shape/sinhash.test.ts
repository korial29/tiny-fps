import { expect, test } from 'vitest';
import { sinHash2 } from './sinhash.ts';

test("sinHash2 keeps its values on the screens' lattice", () => {
  expect(sinHash2(0, 0)).toBe(0);
  expect(sinHash2(1, 2)).toBeCloseTo(0.36383144716819515, 9);
  expect(sinHash2(3, 5)).toBeCloseTo(0.3563305985335319, 9);
});
