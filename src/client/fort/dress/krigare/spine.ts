// A roof's ridge as a beast's spine in forged alloy: a saddle and a blade on each vertebra, taller to the gables, ribs
// of bone down the slope between.
import type { Vec3 } from '../../../mesh';
import { rod, slab } from '../../../yard/kit';
import type { Stuff } from '../../stuff';
import { blade, forged } from './alloy';
import { bone } from './logs';

/** Along x from `a` to `b` at `z`; `y` its height at t (-1 to 1); `k` its size; `down`: the slope's points under it, out from the ridge [off, y]. */
export const spine = (
  s: Stuff,
  [a, b]: readonly [number, number],
  z: number,
  y: (t: number) => number,
  {
    k = 1,
    n = 13,
    down,
  }: { k?: number; n?: number; down?: (t: number) => [number, number][] } = {},
) => {
  const alloy = forged(s, 1);
  const half = (b - a) / 2;
  const step = half / (n - 1) + 0.06 * k;
  for (let j = 0; j < n; j++) {
    const t = (2 * j) / (n - 1) - 1;
    const [x, h] = [(a + b) / 2 + t * half, y(t)];
    slab(
      alloy,
      [x - step, h - 0.24 * k, z - 0.24 * k],
      [x + step, h + 0.16 * k, z + 0.24 * k],
      0.12 * k,
    );
    const lean = 0.5 * k * Math.sign(t || 1);
    const tall = (1.05 + 0.6 * t * t) * k;
    const path: Vec3[] = [
      [x - lean * 0.4, h + 0.1 * k, z],
      [x + lean * 0.1, h + tall * 0.55, z],
      [x + lean, h + tall, z],
    ];
    blade(alloy, path, [0.5 * k, 0.32 * k, 0], 0.11 * k, [0, 0, 1]);
    if (down && j % 2) {
      const at = down(t);
      for (const w of [-1, 1]) {
        const q = bone(s, 1.15, p => p);
        const p = at.map(([o, v]): Vec3 => [x, v, z + w * o]);
        rod(q, [x, h + 0.02, z + w * 0.2 * k], p[0], 0.12 * k, 5, 0.1 * k);
        rod(q, p[0], [p[1][0] + lean * 0.6, p[1][1], p[1][2]], 0.1 * k, 5, 0.03 * k);
      }
    }
  }
};
