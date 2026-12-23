// The clumps' small parts, drawn only, over their boxes (gen/open/highline/clumps.ts): a container's
// ribs and door bars, a pavilion's posts and lit eave, a skylight's frame. The air-conditioning
// plant is Highline's own (../plant.ts).
import type { Clump } from '../../../shared/gen/open/types';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import type { Tiers } from '../../render/detail/tiers';
import { cube } from '../parts';
import { flat } from './boxes';
import { RIB, STRIP } from './data';

/** The clump's own frame: `a` along its long side, `b` across, `h` over the floor. */
const frame = ({ q }: Clump, y: number) => {
  const [w, d] = [q[2] - q[0], q[3] - q[1]];
  const wide = w >= d;
  const box = (lo: Vec3, hi: Vec3): [Vec3, Vec3] => {
    const at = ([a, h, b]: Vec3): Vec3 =>
      wide ? [q[0] + a, y + h, q[1] + b] : [q[0] + b, y + h, q[1] + a];
    return [at(lo), at(hi)];
  };
  return { L: Math.max(w, d), D: Math.min(w, d), box };
};

/** The parts of a clump on the floor at `y`; `paint` its container's tint code. */
export const props = (c: Clump, y: number, t: Tiers, f: Tiers, paint: number) => {
  const { L, D, box } = frame(c, y);
  if (c.k === 'container') {
    for (let a = 0.3; a < L - 0.3; a += RIB.PITCH) {
      for (const [b0, b1] of [
        [-RIB.OUT, 0],
        [D, D + RIB.OUT],
      ]) {
        cube(f.near, ...box([a, 0.18, b0], [a + RIB.W, 2.72, b1]), paint + 0.9, TEX.PAINT);
      }
    }
    // The corner posts, the rails and the door's bars.
    for (const a of [-0.04, L - 0.14]) {
      for (const b of [-0.06, D - 0.12]) {
        cube(f.base, ...box([a, 0, b], [a + 0.18, 2.96, b + 0.18]), paint + 0.7, TEX.PAINT);
      }
    }
    for (const b of [-0.06, D - 0.06]) {
      for (const h of [0, 2.8]) {
        cube(f.bare, ...box([0, h, b], [L, h + 0.16, b + 0.12]), paint + 0.7, TEX.PAINT);
      }
    }
    for (const b of [0.45, 1.05, D - 1.1, D - 0.5]) {
      cube(f.near, ...box([L, 0.15, b], [L + 0.07, 2.75, b + 0.06]), 0.8);
    }
  } else if (c.k === 'pavilion') {
    for (const a of [0.3, L / 2 - 0.12, L - 0.54]) {
      for (const b of [0.3, D - 0.54]) {
        cube(f.base, ...box([a, 0.3, b], [a + 0.24, 3.1, b + 0.24]), 0.6);
      }
    }
    for (const b of [0.06, D - 0.12]) {
      flat(t.bare, ...box([0.4, 3.02, b], [L - 0.4, 3.02 + STRIP.H, b + 0.06]), STRIP.RGB, -2);
    }
    // Its roof is seen from above: a rim and two hatches.
    cube(f.base, ...box([1.6, 3.5, 1.4], [3.4, 3.72, D - 1.4]), 0.8);
    cube(f.base, ...box([L - 4.6, 3.5, 1.4], [L - 1.6, 3.95, D - 1.4]), 0.7);
  } else if (c.k === 'skylight') {
    const n = Math.round(L / 1.2);
    for (let i = 0; i <= n; i++) {
      const a = 0.4 + ((L - 0.86) * i) / n;
      cube(f.bare, ...box([a, 0.5, 0.36], [a + 0.06, 1.2, D - 0.36]), 0.75);
    }
    for (const b of [0.36, D / 2 - 0.03, D - 0.42]) {
      cube(f.bare, ...box([0.36, 1.12, b], [L - 0.36, 1.21, b + 0.06]), 0.75);
    }
  } else if (c.k === 'crates') {
    for (const h of [0.02, 0.6, 1.2]) {
      cube(f.bare, ...box([-0.04, h, -0.04], [1.94, h + 0.1, 1.94]), 0.55);
    }
  } else if (c.k === 'screen') {
    cube(f.bare, ...box([-0.05, 1.2, 0.12], [L + 0.05, 1.28, D - 0.12]), 0.9, TEX.CONCRETE);
  }
};
