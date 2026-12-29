// On the Krigare ship's back: the reactor's drum aglow in a cage of ribs, the cowl before it, the raked stacks.
import type { Vec3 } from '../../mesh';
import { bent, lathed, paired, pipe } from '../../caves/ship/kit';
import {
  BLACK,
  BRASS,
  EMBER,
  EMBER_DEEP,
  GUN,
  IRON,
  REACTOR,
  RUST,
  STACKS,
  STEEL,
  WORNED,
} from './data';
import { bar } from '../lathe';
import { box, drawn, plateOn } from '../solid';
import type { Quad } from '../solid';
import { layer } from '../../shape/emit';

export const back = (out: number[], lod: number, paint: number[]) => {
  const { y, r, z, ribs, rib, cowl, cowlW: w } = REACTOR;
  const fine = lod > 2;
  const sides = fine ? 12 : lod ? 8 : 5;
  const long = z[1] - z[0];
  const drum = [
    [r, 0],
    [r, long],
  ] as const;
  lathed(out, drum, sides, [0, y, z[0]], [0, 0, 1], { rgb: EMBER_DEEP, l: -2 });
  for (let k = 0; k < ribs.n; k++) {
    if (!lod && k % 3) {
      continue;
    }
    const a = ribs.z + k * ribs.step;
    const b = a + ribs.long * (lod ? 1 : 2.6);
    const rgb = k === 3 ? RUST : k % 2 ? GUN : IRON;
    const at = lod ? rib : rib.filter((_, i) => i % 5 !== 1 && i !== 4);
    drawn(out, at, 'z', a, b, rgb, { bevel: fine ? 0.04 : 0, but: [at.length + 1], worn: 1.4 });
  }
  drawn(out, cowl, 'x', -w, w, GUN, { bevel: fine ? 0.05 : 0, but: [5] });
  paired(out, o => stacks(o, lod));
  if (!lod) {
    return;
  }
  // The cowl's cheeks in the team's paint, for who looks down on it.
  paired(out, o => {
    const [, a, b, c] = cowl;
    const q: Quad = [
      [w, a[1] + 0.05, a[0] + 0.5],
      [w, a[1] + 0.05, c[0]],
      [w, b[1] - 0.06, c[0]],
      [w, b[1] - 0.06, b[0] + 0.08],
    ];
    plateOn(o, q, paint, { from: [0, 3.5, -1.2], t: 0.035, lod, seed: 201, wear: 1, rivets: 0.2 });
  });
  if (!fine) {
    return;
  }
  // The drum's hoops, seen between the ribs; the ribs' bolts and their caps' worn plates.
  for (let k = 0; k < ribs.n - 1; k++) {
    const m = ribs.z + (k + 1) * ribs.step - (ribs.step - ribs.long) / 2;
    bar(out, [0, y, m - 0.03], [0, y, m + 0.03], [r + 0.02, r + 0.02], 12, BLACK);
  }
  for (let k = 0; k < ribs.n; k++) {
    const a = ribs.z + k * ribs.step;
    const top: Quad = [
      [-0.26, 3.98, a + 0.06],
      [0.26, 3.98, a + 0.06],
      [0.26, 3.98, a + ribs.long - 0.06],
      [-0.26, 3.98, a + ribs.long - 0.06],
    ];
    const look = { from: [0, 3, a] as Vec3, t: 0.025, lod, seed: 211 + k, wear: 0.6, rivets: 0.44 };
    plateOn(out, top, k % 2 ? IRON : WORNED, look);
    paired(out, o => {
      const m = a + ribs.long / 2;
      box(o, [0.68, 3.33, m], [0.06, 0.09, 0.15], WORNED, { but: [0, 5] });
    });
  }
  // Coolant along each side of the cage, over its feet; the cowl's feed pipes.
  paired(out, o => {
    const line: Vec3[] = [
      [0.5, 3.5, -1.4],
      [0.78, 3.52, -1.1],
      [0.82, 3.48, -0.7],
      [0.82, 3.46, 3.5],
      [0.7, 3.5, 3.95],
    ];
    pipe(o, line, 0.045, 6, { rgb: BRASS });
    const low: Vec3[] = [
      [0.4, 3.62, -1.75],
      [0.62, 3.6, -1.95],
      [0.92, 3.52, -1.9],
      [1.0, 3.42, -1.6],
    ];
    pipe(o, bent(low, 2), 0.05, 5, { rgb: BLACK });
  });
  // Louvres down the cowl's brow, behind the emblem.
  for (const d of [-1.12, -1.0, -0.88]) {
    box(out, [0, 3.955, d], [0.42, 0.018, 0.035], BLACK, { but: [0] });
  }
};

const stacks = (o: number[], lod: number) => {
  const { z, foot, head, r } = STACKS;
  const fine = lod > 2;
  const sides = fine ? 7 : lod ? 5 : 3;
  for (const [k, d] of z.entries()) {
    if (!lod && k === 1) {
      continue;
    }
    const at = (t: number): Vec3 => [
      foot[0] + (head[0] - foot[0]) * t,
      foot[1] + (head[1] - foot[1]) * t,
      d + head[2] * t,
    ];
    bar(o, at(0), at(1), r, sides, lod ? (k === 1 ? RUST : GUN) : IRON);
    if (!lod) {
      continue;
    }
    // Its mouth: ember a little way in, under a worn lip.
    ember(o, at(0.985), at(1.0), r[1], sides);
    if (!fine) {
      continue;
    }
    bar(o, at(0.93), at(1.02), [r[1] + 0.03, r[1] + 0.02], sides, STEEL);
    bar(o, at(1.02), at(0.97), [r[1] + 0.02, r[1] - 0.04], sides, BLACK);
    bar(o, at(0.0), at(0.14), [r[0] + 0.07, r[0] + 0.05], sides, IRON);
    // A hoop round it.
    bar(o, at(0.45), at(0.52), [r[0] + 0.02, r[0] + 0.02], sides, WORNED);
  }
};

/** The glow in a mouth, flat across it. */
const ember = (o: number[], a: Vec3, b: Vec3, r: number, sides: number) => {
  const from = o.length;
  bar(o, a, b, [r, 0], sides, EMBER);
  layer(o, from, -2);
};
