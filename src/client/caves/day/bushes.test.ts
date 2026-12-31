import { expect, it } from 'vitest';
import { bushesOn } from './bushes';

it('finds the leaves before him, the more the nearer to his way, not those behind him or past the camera', () => {
  const on = (x: number, z: number) => bushesOn([0, 0], [4, 0], [{ x, z, r: 0.6 }]);
  expect(on(2, 0.1)).toBeGreaterThan(on(2, 0.5));
  for (const [x, z] of [
    [0.3, 0.5],
    [2, 0.5],
    [4.3, 0],
  ]) {
    expect(on(x, z), `${x} ${z}`).toBeGreaterThan(0.1);
  }
  expect([on(2, 1), on(-0.4, 0), on(5, 0)]).toEqual([0, 0, 0]);
});
