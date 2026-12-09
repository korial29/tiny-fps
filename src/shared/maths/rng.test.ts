import { expect, test } from 'vitest';
import { lcgSigned } from './rng.ts';

test('lcgSigned(90) keeps its first values, in [-1, 1)', () => {
  const rand = lcgSigned(90);
  expect(rand()).toBeCloseTo(-0.7522045918740332, 12);
  expect(rand()).toBeCloseTo(-0.4919930212199688, 12);
  expect(rand()).toBeCloseTo(0.650161684025079, 12);
});
