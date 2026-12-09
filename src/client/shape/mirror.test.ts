import { expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { mirrorZ } from './mirror';

it('mirrors z across zed/2, flips the normal and swaps two vertices to keep the front', () => {
  const vert = (z: number) => [1, 2, z, 0, 0, 1, 0.1, 0.2, 0.3, 0.4];
  const v = [...vert(10), ...vert(20), ...vert(30)];
  const m = mirrorZ(v, 100);
  expect(m).toHaveLength(3 * STRIDE);
  expect([m[2], m[2 + STRIDE], m[2 + 2 * STRIDE]]).toEqual([90, 70, 80]);
  expect(m[5]).toBe(-1);
  expect(v[5]).toBe(1);
});
