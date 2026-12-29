// The Hyoko's evacuation ship: their twin-bladed craft (client/dropship/hyoko/), its bay open.
import { ROLE } from '../../../shared/kit';
import type { Vec3 } from '../../mesh';
import {
  BLACK,
  CYAN,
  CYAN_DEEP,
  FROST,
  SLATE,
  SNOW,
  STEEL,
  VERMILION,
} from '../../dropship/hyoko/data';
import { HYOKO as KIND } from '../../dropship/hyoko/model';
import { flat, shell } from '../../dropship/hyoko/shell';
import { bar } from '../../dropship/lathe';
import { box } from '../../dropship/solid';
import type { Quad } from '../../dropship/solid';
import { assembled } from './assemble';
import { cabin } from './cabin';
import { CABIN, HYOKO as H, RAMP } from './data';
import { crest, lathed, paired } from './kit';

/** What fills the bay: white wall panels, lines of light, a screen a bay, the round lock of its inner door. */
const hold = (out: number[], end: number) => {
  const { x, y, lean, bay } = CABIN;
  const mid = (RAMP.z + end) / 2;
  const half = (RAMP.z - end) / 2;
  paired(out, o => {
    // Where the wall leans in, and along the foot of the benches.
    box(o, [x - 0.045, lean + 0.02, mid], [0.02, 0.022, half - 0.1], CYAN, { l: -2, foot: 1 });
    box(o, [0.72, y + 0.02, mid], [0.014, 0.012, half - 0.1], CYAN_DEEP, { l: -2, foot: 1 });
    for (let k = 0; k < 5; k++) {
      const z = RAMP.z - (k + 0.5) * bay;
      const from: Vec3 = [3, 2, z];
      const wall = (z0: number, z1: number, y0: number, y1: number): Quad => [
        [x, y0, z + z0],
        [x, y0, z + z1],
        [x, y1, z + z1],
        [x, y1, z + z0],
      ];
      shell(o, wall(0.37, -0.37, y + 1.22, lean - 0.05), k % 2 ? FROST : SNOW, {
        from,
        t: 0.02,
        lod: 3,
        seed: 551 + k,
      });
      // A screen on every other panel, a locker on the rest.
      const q = wall(0.2, -0.2, y + 1.28, lean - 0.03).map(([, h, d]): Vec3 => [x - 0.024, h, d]);
      flat(o, q as unknown as Quad, from, k % 2 ? SLATE : BLACK);
      if (k % 2 === 0) {
        for (const [i, [a, b]] of [
          [0.16, -0.13],
          [0.16, -0.02],
          [0.16, -0.08],
        ].entries()) {
          const h = y + 1.31 + 0.04 * i;
          const line = wall(a, b, h, h + 0.014).map(([, v, d]): Vec3 => [x - 0.028, v, d]);
          flat(o, line as unknown as Quad, from, i ? CYAN : CYAN_DEEP, -2);
        }
      }
    }
  });
  // The door: two leaves, their joint, a round lock with a vermilion ring.
  const z = end + 0.07;
  for (const s of [-1, 1]) {
    const leaf: Quad = [
      [s * 0.012, y + 0.1, z],
      [s * 0.36, y + 0.1, z],
      [s * 0.36, y + 1.64, z],
      [s * 0.012, y + 1.64, z],
    ];
    shell(out, leaf, SNOW, { from: [0, 2, end - 1], t: 0.025, lod: 3, seed: 561 + s });
  }
  const c: Vec3 = [0, y + 0.95, z + 0.02];
  bar(out, c, [0, c[1], z + 0.05], [0.2, 0.19], 20, SLATE, 'b');
  lathed(
    out,
    [
      [0.17, 0.052],
      [0.13, 0.056],
    ],
    20,
    [0, c[1], z],
    [0, 0, 1],
    { rgb: VERMILION },
  );
  bar(out, [0, c[1], z + 0.05], [0, c[1], z + 0.07], [0.07, 0.06], 12, STEEL, 'b');
  box(out, [0, y + 1.78, z + 0.05], [0.16, 0.018, 0.02], CYAN, { l: -2, foot: 1 });
};

export const hyoko = () =>
  assembled(KIND, VERMILION, CYAN, still => {
    cabin(still, { ...H, lamp: [0.75, 1.25, 1.45], bays: 5, more: hold });
    // Their emblem on the hood over the ramp.
    crest(still, ROLE.NINJA, [0, 3.635, 4.582], [1, 0, 0], [0, 1, 0], 0.2);
  });
