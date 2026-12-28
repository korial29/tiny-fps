// The Hyoko's weak spots: plaster off its bamboo laths, a latticed pane, a bronze grate with rings.
import type { Weak } from '../../../../shared/infiltration/types';
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { arc, tube } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { rod, slab } from '../../../yard/kit';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import type { Dress } from '../types';

/** Mud and laths where the plaster is off; each blow breaks more of them. */
const laths = (s: Stuff, { min, max }: Weak, n: number) => {
  const [y0, y1] = [max[1] * 0.12, max[1] * 0.95];
  const [cy, cz] = [max[1] * 0.56, (min[2] + max[2]) / 2 + 0.08];
  slab(
    s.of('sack', 0.42, TEX.STONE),
    [min[0] + 0.2, 0, min[2]],
    [max[0] - 0.13, max[1], max[2]],
    0.01,
  );
  for (const x of [max[0] - 0.075, min[0] + 0.09]) {
    const cane = (i: number, a: Vec3, b: Vec3, r: number) => {
      const k = s.of('sack', 0.85 + 0.4 * chance(i, x, 3), TEX.WOOD);
      rod(k, a, b, r, 5);
    };
    const [m, l] = [9, 15];
    for (let i = 0; i < m; i++) {
      const z = min[2] + ((max[2] - min[2]) * (i + 0.5)) / m;
      const hole = n && Math.abs(z - cz) < 0.12 + 0.11 * n;
      const h = 0.16 + 0.14 * n * chance(i, 5);
      for (const [a, b] of hole
        ? [
            [y0, cy - h],
            [cy + h, y1],
          ]
        : [[y0, y1]]) {
        cane(i, [x, a, z], [x + (hole ? 0.05 : 0), b, z], 0.022);
      }
    }
    for (let i = 0; i < l; i++) {
      const y = y0 + ((y1 - y0) * (i + 0.5)) / l;
      const hole = n && Math.abs(y - cy) < 0.16 + 0.12 * n;
      const h = 0.13 + 0.12 * n * chance(i, 9);
      for (const [a, b] of hole
        ? [
            [min[2], cz - h],
            [cz + h, max[2]],
          ]
        : [[min[2], max[2]]]) {
        cane(i + 20, [x + 0.03, y, a], [x + 0.03, y, b], 0.017);
      }
    }
  }
};

/** Three rings linked between the bars, a smaller one in each: a pattern, no sign. */
const rings = (k: Ink, h: number, w: number) => {
  const r = w * 0.3;
  for (const [z, y] of [
    [-w * 0.56, h * 0.74],
    [0, h * 0.74],
    [w * 0.56, h * 0.74],
    [-w * 0.28, h * 0.3],
    [w * 0.28, h * 0.3],
  ]) {
    for (const q of [r, r * 0.5]) {
      tube(
        k,
        arc(z, y, q, 0, 2 * Math.PI, 12).map(([a, b]): Vec3 => [-0.035, b, a]),
        0.018,
        5,
      );
    }
  }
};

export const WEAK: Dress['weak'] = {
  core: laths,
  window: {
    z: 3,
    y: 4,
    t: 0.016,
    // A heavier timber frame round the lattice, on the wall.
    more: (s, { min, max }) => {
      const k = s.of('wood', 1);
      for (const z of [min[2] - 0.05, max[2] + 0.05]) {
        slab(k, [min[0] - 0.07, min[1], z - 0.06], [min[0] + 0.05, max[1] + 0.1, z + 0.06], 0.02);
      }
      slab(
        k,
        [min[0] - 0.08, max[1], min[2] - 0.2],
        [min[0] + 0.05, max[1] + 0.13, max[2] + 0.2],
        0.02,
      );
    },
  },
  grate: rings,
  chips: { wall: [0.42, 0.43, 0.45], grate: [0.3, 0.2, 0.08] },
};
