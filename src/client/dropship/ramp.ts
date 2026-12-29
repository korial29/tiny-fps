// The dropship's rear ramp, built round its hinge, and how it turns on it, for whatever draws it.
import type { Vec3 } from '../mesh';
import { RAMP_L, RAMP_T, RAMP_W, RAMP_Y } from '../../shared/tactics/dropship/data';
import { DARK, FRAME, HIDE, IRON, PALE, PLATE, SIGN } from './data';
import { box, plateOn, wedge } from './solid';
import type { Quad } from './solid';

/** The ramp's angle about its hinge down from level: shut it stands up (-90°), down it rests its lip on the ground. */
const SHUT = -Math.PI / 2;
const DOWN = Math.asin(Math.min(1, RAMP_Y / RAMP_L));

/** The ramp's own y and z in the ship's space, `k` of the way down (0 shut, 1 on the ground). */
export const rampAxes = (k: number): [y: Vec3, z: Vec3] => {
  const a = SHUT + (DOWN - SHUT) * k;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [
    [0, c, s],
    [0, -s, c],
  ];
};

/** The level quad from x0 to x1 and z0 to z1 at the height y. */
const flat = (x0: number, x1: number, z0: number, z1: number, y: number): Quad => [
  [x0, y, z0],
  [x1, y, z0],
  [x1, y, z1],
  [x0, y, z1],
];

/** The ramp round its hinge (the origin), lying along +z with its walking face up (+y); shut, its other face is the ship's back. */
export const ramp = (out: number[], lod: number, paint: number[]) => {
  const [w, l, t] = [RAMP_W / 2, RAMP_L, RAMP_T];
  const fine = lod > 2;
  box(out, [0, -t / 2, l / 2], [w, t / 2, l / 2], FRAME, { bevel: fine ? 0.025 : 0, foot: 1 });
  if (!lod) {
    return;
  }
  const from: Vec3 = [0, -5, 1];
  // Two plates to walk on, worn, the treads across them.
  for (const [k, [a, b]] of [
    [0.1, 1.2],
    [1.24, 2.2],
  ].entries()) {
    const look = { from, t: 0.012, lod, seed: 151 + k, wear: 1 };
    plateOn(out, flat(-0.98, 0.98, a, b, 0), PLATE, look);
  }
  const treads = fine ? 9 : 5;
  for (let k = 0; k < treads; k++) {
    const z = 0.2 + (k * 1.95) / (treads - 1);
    box(out, [0, 0.018, z], [0.86, 0.018, fine ? 0.024 : 0.05], IRON, { but: [0, 3, 5] });
  }
  // The lip's sign: stripes across it, set in black.
  plateOn(out, flat(-1.16, 1.16, 2.26, 2.44, 0), DARK, { from, t: 0.006, lod: 2, seed: 0 });
  for (let k = 0; k < (fine ? 9 : 0); k++) {
    const x = -1.08 + k * 0.245;
    const q: Quad = [
      [x, 0.006, 2.28],
      [x + 0.11, 0.006, 2.28],
      [x + 0.19, 0.006, 2.42],
      [x + 0.08, 0.006, 2.42],
    ];
    plateOn(out, q, SIGN, { from, t: 0.006, lod: 2, seed: k });
  }
  for (const s of [-1, 1]) {
    // The kerbs: low where the doorway's corners come down on them, shut.
    const kerbs = [
      [0.09, 0.05, 1.42],
      [0.03, 1.44, 2.24],
    ];
    for (const [h, a, b] of kerbs) {
      const side = (x: number): Quad => [
        [s * x, -0.01, a],
        [s * x, h, a],
        [s * x, h, b],
        [s * x, -0.01, b],
      ];
      const bevel = fine && h > 0.05 ? 0.018 : 0;
      wedge(out, side(1.09), side(1.245), IRON, { bevel, worn: 1.6, but: fine ? [] : [3, 5] });
    }
  }
  under(out, lod, paint);
};

/** Its other face: what closes the ship's back, armoured, the team's band across it. */
const under = (out: number[], lod: number, paint: number[]) => {
  const y = -RAMP_T;
  const look = { from: [0, 5, 1] as Vec3, lod, rivets: 0.24 };
  const rows = [
    [0.12, 0.82],
    [1.16, 1.72],
    [1.78, 2.38],
  ];
  if (lod < 3) {
    plateOn(out, flat(-1.12, 1.12, 0.12, 0.82, y), PLATE, { ...look, t: 0.04, seed: 161 });
    plateOn(out, flat(-1.12, 1.12, 1.16, 2.38, y), PALE, { ...look, t: 0.04, seed: 162 });
  }
  for (const s of lod < 3 ? [] : [-1, 1]) {
    for (const [k, [a, b]] of rows.entries()) {
      const seed = 161 + k + 5 * s;
      const q = flat(s * 0.05, s * 1.12, a, b, y);
      plateOn(out, q, k === 2 ? PALE : PLATE, { ...look, t: 0.04, seed, wear: 1 });
    }
  }
  plateOn(out, flat(-1.12, 1.12, 0.88, 1.1, y), paint, { ...look, t: 0.045, seed: 171, wear: 0.9 });
  if (lod < 3) {
    return;
  }
  for (const s of [-1, 1]) {
    box(out, [s * 1.19, y - 0.02, 1.2], [0.04, 0.045, 1.1], IRON, { bevel: 0.012, worn: 1.6 });
    // A step cut in it, its handle, its latches at the top.
    box(out, [s * 0.6, y - 0.038, 0.47], [0.2, 0.012, 0.09], DARK, { foot: 1 });
    box(out, [s * 0.6, y - 0.055, 0.5], [0.2, 0.012, 0.014], PALE, { foot: 1 });
    box(out, [s * 0.86, y - 0.04, 2.3], [0.1, 0.035, 0.09], HIDE, { bevel: 0.015, worn: 2 });
  }
};
