// The Krigare ship's ramp, built round its hinge as ../ramp.ts rampAxes() turns it: a grate of cleats to walk on; its
// other face, which shuts the ship, a door of slabs under crossed girders.
import type { Vec3 } from '../../mesh';
import { RAMP_L, RAMP_T, RAMP_W } from '../../../shared/tactics/dropship/data';
import { BLACK, GUN, IRON, RUST, SHELL, STEEL, WORNED } from './data';
import { bar } from '../lathe';
import { box, plateOn, wedge } from '../solid';
import type { Quad } from '../solid';

const flat = (x0: number, x1: number, z0: number, z1: number, y: number): Quad => [
  [x0, y, z0],
  [x1, y, z0],
  [x1, y, z1],
  [x0, y, z1],
];

export const ramp = (out: number[], lod: number, paint: number[]) => {
  const [w, l, t] = [RAMP_W / 2, RAMP_L, RAMP_T];
  const fine = lod > 2;
  box(out, [0, -t / 2, l / 2], [w, t / 2, l / 2], lod ? GUN : IRON, {
    bevel: fine ? 0.03 : 0,
    foot: 1,
  });
  if (!lod) {
    return;
  }
  const from: Vec3 = [0, -5, 1];
  // Three planks of iron along it, worn down the middle.
  for (const [k, [a, b]] of [
    [-0.98, -0.36],
    [-0.33, 0.33],
    [0.36, 0.98],
  ].entries()) {
    if (fine || k === 1) {
      const [x0, x1] = fine ? [a, b] : [-0.98, 0.98];
      const look = { from, t: 0.012, lod, seed: 261 + k, wear: 1, rivets: 0.3 };
      plateOn(out, flat(x0, x1, 0.1, 2.24, 0), k === 1 ? WORNED : IRON, look);
    }
  }
  // Cleats across it, each bent to a point up the slope.
  const n = fine ? 7 : 4;
  for (let k = 0; k < n; k++) {
    const z = 0.32 + (k * 1.72) / (n - 1);
    for (const s of fine ? [-1, 1] : [0]) {
      const h = 0.034;
      const d = fine ? 0.028 : 0.05;
      const [x0, x1, z0, z1] = s ? [0.01 * s, 0.88 * s, z - 0.1, z + 0.05] : [-0.88, 0.88, z, z];
      const end = (x: number, m: number): Quad => [
        [x, 0.008, m + d],
        [x, h, m + d * 0.7],
        [x, h, m - d * 0.7],
        [x, 0.008, m - d],
      ];
      wedge(out, end(x0, z0), end(x1, z1), BLACK, { foot: 1, but: [0, 1, 5] });
    }
  }
  // The lip: a steel edge with its teeth.
  box(out, [0, -0.03, l - 0.07], [w - 0.03, 0.045, 0.075], STEEL, {
    bevel: fine ? 0.02 : 0,
    foot: 1,
  });
  for (const s of [-1, 1]) {
    // The kerbs: low where the doorway's corners come down on them, shut.
    for (const [h, a, b] of [
      [0.09, 0.05, 1.42],
      [0.03, 1.44, 2.36],
    ]) {
      const side = (x: number): Quad => [
        [s * x, -0.01, a],
        [s * x, h, a],
        [s * x, h, b],
        [s * x, -0.01, b],
      ];
      const bevel = fine && h > 0.05 ? 0.02 : 0;
      wedge(out, side(1.06), side(1.245), IRON, { bevel, worn: 1.6, but: fine ? [] : [3, 5] });
    }
  }
  under(out, lod, paint);
};

const under = (out: number[], lod: number, paint: number[]) => {
  const y = -RAMP_T;
  const fine = lod > 2;
  const look = { from: [0, 5, 1] as Vec3, lod, wear: 1, rivets: 0.26 };
  if (!fine) {
    plateOn(out, flat(-1.12, 1.12, 0.12, 1.05, y), SHELL, { ...look, t: 0.04, seed: 271 });
    plateOn(out, flat(-1.12, 1.12, 1.43, 2.38, y), IRON, { ...look, t: 0.04, seed: 272 });
  } else {
    for (const s of [-1, 1]) {
      plateOn(out, flat(s * 0.03, s * 1.14, 0.1, 1.05, y), s > 0 ? IRON : RUST, {
        ...look,
        t: 0.04,
        seed: 273 + s,
      });
      plateOn(out, flat(s * 0.03, s * 1.14, 1.43, 2.4, y), s > 0 ? WORNED : IRON, {
        ...look,
        t: 0.04,
        seed: 276 + s,
      });
    }
  }
  // The bar across it, in the ship's paint; the girders crossed on the lower half and the upper.
  plateOn(out, flat(-1.2, 1.2, 1.1, 1.38, y), paint, { ...look, t: 0.045, seed: 279 });
  if (!fine) {
    return;
  }
  for (const [a, b] of [
    [0.14, 1.03],
    [1.45, 2.36],
  ]) {
    for (const s of [-1, 1]) {
      // One over the other.
      const h = y - 0.04 - (s > 0 ? 0 : 0.012);
      const end = (x: number, z: number): Quad => [
        [x, h, z - 0.05],
        [x, h, z + 0.05],
        [x, h - 0.036, z + 0.035],
        [x, h - 0.036, z - 0.035],
      ];
      wedge(out, end(-1.08, s > 0 ? a : b), end(1.08, s > 0 ? b : a), GUN, {
        but: [0, 1, 2],
        foot: 1,
      });
    }
    const m = (a + b) / 2;
    bar(out, [0, y - 0.05, m], [0, y - 0.08, m], [0.13, 0.11], 8, STEEL, true);
  }
  for (const s of [-1, 1]) {
    // Its bolts, thrown into the posts when it shuts; the lugs its rams pull on.
    bar(out, [s * 0.72, y - 0.05, 1.24], [s * 1.2, y - 0.05, 1.24], [0.036, 0.036], 6, STEEL, true);
    box(out, [s * 0.72, y - 0.05, 1.24], [0.07, 0.035, 0.08], BLACK);
    box(out, [s * 1.18, y - 0.02, 0.6], [0.05, 0.05, 0.12], WORNED, { bevel: 0.018 });
  }
};
