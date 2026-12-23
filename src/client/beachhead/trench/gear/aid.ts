// The aid post's equipment (shared/beachhead/gear.ts): stretchers on trestles under an awning, chests, oxygen
// cylinders. No cross on any of it, no white box: that is the health pack's look (render/props.ts kit()).
import { GEAR, gearFloor, type Piece } from '../../../../shared/beachhead/gear';
import { grid } from '../../../shape/grid';
import { slopes } from '../../../shape/normal';
import { unit, type Vec3 } from '../../../mesh';
import { flat } from '../../paint';
import { always } from '../kit';
import { spoilAt } from '../field';
import { AWNING, PAINTS } from './data';
import { block, cable, casing, pole, stand, turned, type At } from './kit';
import type { Steps } from '../../../render/detail/steps';

/**
 * A sheet of cloth through `f` (u, v in 0 to 1), `n` by `m`: one face, its light the sky's from below too, as thin
 * cloth in the sun has it (the scenery is drawn from both sides), at every distance.
 */
const sheet = (
  o: Steps,
  f: (u: number, v: number) => Vec3,
  n: number,
  m: number,
  rgb: (u: number, v: number) => number[],
) =>
  always(o, f(0.5, 0.5), all =>
    grid(all, n, m, (i, j) => {
      const [u, v] = [i / n, j / m];
      const q = unit(slopes(f, u, v, 0.02, [0, 0], [1, 1]));
      return [f(u, v), q[1] < 0 ? (q.map(c => -c) as Vec3) : q, rgb(u, v)];
    }),
  );

/** A stretcher on two folding trestles, its canvas sagging, a blanket folded at its foot, a pillow. */
const stretcher = (o: Steps, g: Piece, blanket: number[]) => {
  const w = stand(g);
  const deep = g.half[1] > g.half[0];
  const at: At = (x, y, z) => (deep ? w(z, y, x) : w(x, y, z));
  const { steel, sand, linen, dark } = PAINTS;
  for (const z of [-0.27, 0.27]) {
    pole(o, at(-1.04, 0.64, z), at(1.04, 0.64, z), 0.022, sand, 7);
    for (const s of [-1, 1]) {
      pole(o, at(s * 0.86, 0.64, z), at(s * 1.05, 0.64, z), 0.03, dark, 7);
    }
  }
  const top = (u: number, v: number): Vec3 =>
    at(-0.84 + 1.68 * u, 0.655 - 0.05 * Math.sin(Math.PI * v), -0.28 + 0.56 * v);
  sheet(o, top, 4, 6, () => linen.map(c => c * 0.8));
  for (const x of [-0.62, 0.62]) {
    for (const s of [-1, 1]) {
      pole(o, at(x + 0.03 * s, 0, 0.3 * s), at(x + 0.03 * s, 0.62, -0.28 * s), 0.018, steel, 6);
    }
    pole(o, at(x, 0.02, -0.3), at(x, 0.02, 0.3), 0.014, steel, 5);
  }
  const fold = (x0: number, x1: number, y: number, h: number, z: number, rgb: number[]) =>
    deep
      ? block(o, w, [-z, y, x0], [z, y + h, x1], flat(rgb), h * 0.4, false)
      : block(o, w, [x0, y, -z], [x1, y + h, z], flat(rgb), h * 0.4, true);
  fold(0.42, 0.78, 0.635, 0.06, 0.24, blanket);
  fold(
    0.44,
    0.77,
    0.69,
    0.05,
    0.23,
    blanket.map(v => v * 1.2),
  );
  fold(-0.8, -0.5, 0.63, 0.085, 0.19, linen);
};

const chests = (o: Steps) => {
  const at = stand(GEAR.chests);
  casing(o, at, [-0.5, -0.38, 0.5, 0.36], 0, 0.42, PAINTS.sand, -1);
  casing(o, at, [-0.46, -0.36, 0.46, 0.3], 0.43, 0.32, PAINTS.olive, -1);
  casing(o, at, [-0.42, -0.3, 0.1, 0.18], 0.76, 0.22, PAINTS.sand, -1);
  // Rolled dressings beside it.
  for (const [x, z] of [
    [0.2, -0.2],
    [0.33, -0.19],
    [0.27, -0.06],
  ]) {
    turned(
      o,
      at(x, 0.75, z),
      at(x, 0.87, z),
      [
        [0, 0.055],
        [0.95, 0.055],
        [1, 0.045],
      ],
      flat(PAINTS.linen),
      9,
    );
  }
};
/** Four oxygen cylinders strapped in their frame. */
const cylinders = (o: Steps) => {
  const at = stand(GEAR.cylinders);
  const { steel, pale, dark, drab } = PAINTS;
  for (const [i, x] of [-0.3, -0.1, 0.1, 0.3].entries()) {
    const z = i % 2 ? 0.03 : -0.03;
    turned(
      o,
      at(x, 0.05, z),
      at(x, 1.18, z),
      [
        [0, 0.075],
        [0.02, 0.092],
        [0.74, 0.092],
        [0.8, 0.08],
        [0.85, 0.045],
        [0.86, 0.03],
        [0.9, 0.03],
        [0.91, 0.045],
        [1, 0.04],
      ],
      [
        [0.66, drab],
        [0.86, pale],
        [1, steel],
      ],
      10,
    );
  }
  block(o, at, [-0.42, 0, -0.34], [0.42, 0.05, 0.34], flat(dark), 0.015);
  for (const x of [-0.41, 0.41]) {
    cable(
      o,
      [at(x, 0.02, 0.32), at(x, 0.95, 0.2), at(x, 0.98, 0.1), at(x, 0.02, -0.32)],
      0.018,
      steel,
      6,
    );
  }
  for (const y of [0.4, 0.75]) {
    const z = 0.14;
    cable(
      o,
      [
        at(-0.42, y, 0),
        at(-0.4, y, -z),
        at(0.4, y, -z),
        at(0.42, y, 0),
        at(0.4, y, z),
        at(-0.4, y, z),
        at(-0.42, y, 0),
      ],
      0.012,
      dark,
      4,
    );
  }
};

/** The awning over the stretchers: a cloth from the bank behind to two poles before them, in folds between its ropes. */
export const awning = (o: Steps) => {
  const [x0, z0, x1, z1] = AWNING.over;
  const y0 = gearFloor(GEAR.stretcher);
  const f = (u: number, v: number): Vec3 => {
    // v from the front to the back; scalloped along its edges between the poles.
    const dip = AWNING.sag * Math.sin(Math.PI * v) * (0.6 + 0.4 * Math.cos(6 * Math.PI * u));
    const edge = 0.14 * Math.sin(Math.PI * ((u * 3) % 1)) * (1 - v);
    return [
      x0 + (x1 - x0) * u,
      y0 + AWNING.front + (AWNING.back - AWNING.front) * v - dip - edge,
      z0 + (z1 - z0) * v + 0.25 * Math.sin(Math.PI * ((u * 3) % 1)) * (1 - v),
    ];
  };
  sheet(o, f, 24, 8, (u, v) =>
    PAINTS.canvas.map(c => c * (1.05 + 0.12 * Math.cos(6 * Math.PI * u) - 0.1 * v)),
  );
  // Poles at its corners and along its front, on the floor's edge and on the bank; ropes out behind.
  for (const u of [0, 1 / 3, 2 / 3, 1]) {
    const [bx, by, bz] = f(u, 1);
    const foot = spoilAt(bx, bz)[0];
    pole(o, [bx, foot - 0.15, bz], [bx, by + 0.12, bz], 0.028, PAINTS.sand, 6);
    const ez = bz + 1;
    cable(
      o,
      [
        [bx, by + 0.08, bz],
        [bx, spoilAt(bx, ez)[0], ez],
      ],
      0.009,
      PAINTS.rope,
      3,
    );
  }
  for (const u of [0, 1]) {
    const [fx, fy, fz] = f(u, 0);
    const out = u ? 0.75 : -0.75;
    const px = fx + out * 0.25;
    const foot = spoilAt(px, fz)[0];
    pole(o, [px, foot - 0.15, fz], [px, fy + 0.12, fz], 0.03, PAINTS.sand, 6);
    cable(
      o,
      [
        [px, fy + 0.08, fz],
        [px + out * 1.6, spoilAt(px + out * 1.6, fz - 0.4)[0], fz - 0.4],
      ],
      0.009,
      PAINTS.rope,
      3,
    );
    cable(
      o,
      [
        [px, fy + 0.06, fz],
        [fx, fy, fz],
      ],
      0.009,
      PAINTS.rope,
      3,
    );
  }
};

/** A drip on its stand at the head of a stretcher, behind it by the wall. */
export const drip = (o: Steps) => {
  const at = stand(GEAR.stretcher);
  const { steel, pale, dark } = PAINTS;
  const [x, z] = [-0.95, 0.42];
  for (const a of [0, 2.1, 4.2]) {
    pole(o, at(x, 0.1, z), at(x + 0.2 * Math.cos(a), 0, z + 0.2 * Math.sin(a)), 0.013, steel, 5);
  }
  pole(o, at(x, 0.05, z), at(x, 1.75, z), 0.013, steel, 6);
  pole(o, at(x - 0.15, 1.73, z), at(x + 0.15, 1.73, z), 0.01, steel, 5);
  block(o, at, [x + 0.07, 1.4, z - 0.02], [x + 0.21, 1.68, z + 0.02], flat(pale), 0.015);
  cable(
    o,
    [at(x + 0.14, 1.4, z), at(x + 0.13, 1.1, z - 0.05), at(x + 0.25, 0.75, z - 0.25)],
    0.006,
    dark,
    4,
  );
};

/** The round's large pieces. */
export const aid = (o: Steps) => {
  stretcher(o, GEAR.stretcher, PAINTS.blanket);
  stretcher(o, GEAR.stretcher2, PAINTS.tarp);
  chests(o);
  cylinders(o);
};
