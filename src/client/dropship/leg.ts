// The Terrans' landing leg: its housing on the flank (still), then the thigh's two bars and the knee's pin, the shin
// and its rod, the broad foot, each about its joint as legs.ts turns them.
import type { Vec3 } from '../mesh';
import { paired } from '../caves/ship/kit';
import { BRIGHT, DARK, FRAME, HIDE, IRON, JOINTS, LEG, PALE, PLATE, RIVETS, TEMPER } from './data';
import { bar } from './lathe';
import type { Legs } from './legs';
import { box, plateOn, wedge } from './solid';
import type { Quad } from './solid';

/** A box from corner to corner. */
const between = (
  o: number[],
  [x0, x1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  rgb: readonly number[],
  bevel = 0,
  but: readonly number[] = [],
) =>
  box(
    o,
    [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
    [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2],
    rgb,
    { bevel, but },
  );

/** What holds the four legs on the hull: open over the bars' slots, so that the thighs turn in it. */
export const housings = (all: number[], lod: number) =>
  paired(all, o => {
    const { x, y, half, core, cheek } = LEG.housing;
    const [hx, hy] = JOINTS.hip;
    const fine = lod > 2;
    for (const z of [-JOINTS.z, JOINTS.z]) {
      if (!lod) {
        continue;
      }
      const bevel = fine ? 0.03 : 0;
      between(o, [x[0], x[2]], [y[1], y[2]], [z - core, z + core], PLATE, fine ? 0.05 : 0, [5]);
      if (fine) {
        between(o, [x[0], x[1]], [y[0], y[2]], [z - half, z + half], HIDE);
      }
      between(o, [x[0], x[2] - 0.02], [y[2] - 0.17, y[2]], [z - half, z + half], PLATE, bevel, [5]);
      for (const s of [-1, 1]) {
        const [a, b] = [z + s * cheek, z + s * half].sort((p, q) => p - q);
        between(o, [x[0], x[2] - 0.05], [y[1], y[2] - 0.17], [a, b], PLATE, 0, [1, 5]);
      }
      if (!fine) {
        continue;
      }
      const pin = (r: number, w: number, rgb: readonly number[]) =>
        bar(o, [hx, hy, z - w], [hx, hy, z + w], [r, r], 8, rgb, true);
      const front: Quad = [
        [x[2], y[1] + 0.07, z + core - 0.04],
        [x[2], y[1] + 0.07, z - core + 0.04],
        [x[2], y[2] - 0.21, z - core + 0.04],
        [x[2], y[2] - 0.21, z + core - 0.04],
      ];
      const look = { from: [0, 1.8, z] as Vec3, t: 0.035, lod };
      plateOn(o, front, PALE, { ...look, seed: 231 + z, wear: 1, rivets: 0.17 });
      pin(0.11, half + 0.05, BRIGHT);
    }
  });

/** The leg's three pieces; its shin's plate in `paint`. */
export const legsOf = (lod: number, paint: number[]): Legs => ({
  joints: JOINTS,
  temper: TEMPER,
  pieces: [thigh(lod), shin(lod, paint), foot(lod)],
});

const thigh = (lod: number) => {
  const o: number[] = [];
  const { bar: b, pin } = LEG;
  const [x, y] = [JOINTS.knee[0] - JOINTS.hip[0], JOINTS.knee[1] - JOINTS.hip[1]];
  const l = Math.hypot(x, y);
  const up = [-y / l, x / l];
  const fine = lod > 2;
  /** The bar's section `t` of the way to the knee, `h` half as high, from z to z. */
  const end = (t: number, h: number, z0: number, z1: number): Quad => {
    const at = (s: number, z: number): Vec3 => [t * x + s * h * up[0], t * y + s * h * up[1], z];
    return [at(-1, z0), at(-1, z1), at(1, z1), at(1, z0)];
  };
  if (!lod) {
    wedge(o, end(0, b.h[0], -0.4, 0.4), end(1.2, b.h[1], -0.4, 0.4), FRAME, { but: [0, 1] });
    return o;
  }
  for (const s of [-1, 1]) {
    const z = [s * b.z - b.w, s * b.z + b.w] as const;
    const bevel = fine ? 0.035 : 0;
    const but = fine ? [] : [0, 1];
    wedge(o, end(-0.14, b.h[0] * 0.8, ...z), end(1, b.h[1], ...z), FRAME, { bevel, but });
    if (fine) {
      // Its armour along its back.
      const [p, q] = [end(0.12, b.h[0] * 0.8, ...z), end(0.68, b.h[1] * 1.06, ...z)];
      plateOn(o, [p[3], q[3], q[2], p[2]], PLATE, {
        from: [0, -1, z[0]],
        t: 0.035,
        lod,
        seed: 241 + s,
        wear: 1,
        rivets: RIVETS,
      });
    }
  }
  const knee = (r: number, w: number, rgb: readonly number[], sides = 8) =>
    bar(o, [x, y, -w], [x, y, w], [r, r], sides, rgb, true);
  knee(pin.r, pin.half, PLATE, fine ? 14 : 7);
  if (fine) {
    knee(pin.core, pin.half + 0.04, IRON);
    knee(pin.r + 0.02, pin.half - 0.09, IRON, 14);
    knee(0.06, pin.half + 0.055, BRIGHT);
    // A strut across the two bars, and the ram that drives them.
    const m = [0.42 * x, 0.42 * y];
    bar(o, [m[0], m[1], -b.z], [m[0], m[1], b.z], [0.05, 0.05], 8, IRON);
    bar(o, [0.1, -0.06, 0], [0.4, -0.12, 0], [0.075, 0.075], 10, IRON, true);
    bar(o, [0.4, -0.12, 0], [x - 0.1, y, 0], [0.04, 0.04], 8, BRIGHT);
  }
  return o;
};

const shin = (lod: number, paint: number[]) => {
  const o: number[] = [];
  const { shin: S, rod } = LEG;
  const fine = lod > 2;
  const lean = (JOINTS.ankle[0] - JOINTS.knee[0]) / (JOINTS.ankle[1] - JOINTS.knee[1]);
  const x = JOINTS.ankle[0] - JOINTS.knee[0];
  const end = (y: number, h: number, w: number): Quad => [
    [y * lean - h, y, w],
    [y * lean + h, y, w],
    [y * lean + h, y, -w],
    [y * lean - h, y, -w],
  ];
  // From afar it goes all the way to the foot.
  const [top, low] = [end(0.05, S.h[0] * 0.8, S.w[0]), end(lod ? S.to : -1.1, S.h[1], S.w[1])];
  if (!lod) {
    wedge(o, low, top, PLATE, { but: [0, 1] });
    return o;
  }
  wedge(o, low, top, PLATE, { bevel: fine ? 0.05 : 0 });
  bar(o, [x, S.to + 0.05, 0], [x, rod.to, 0], [rod.r, rod.r], fine ? 12 : 6, BRIGHT);
  // The team's plate on its outer face.
  const out = (t: number, w: number): Vec3 => {
    const y = t * S.to;
    return [y * lean + S.h[0] * 0.8 + (S.h[1] - S.h[0] * 0.8) * t, y, w];
  };
  const q: Quad = [out(0.92, 0.18), out(0.92, -0.18), out(0.42, -0.18), out(0.42, 0.18)];
  plateOn(o, q, paint, { from: [-1, -0.5, 0], t: 0.04, lod, seed: 251, wear: 1, rivets: 0.2 });
  if (!fine) {
    return o;
  }
  // Its collar and the rod's gaiter ring, a damper down each side, the brake line.
  bar(o, [x, S.to - 0.05, 0], [x, S.to + 0.01, 0], [rod.r + 0.055, rod.r + 0.055], 12, IRON, true);
  bar(o, [x, rod.to + 0.09, 0], [x, rod.to, 0], [rod.r + 0.035, rod.r + 0.05], 12, IRON, true);
  for (const s of [-1, 1]) {
    const z = s * (S.w[1] + 0.035);
    bar(o, [-0.02, -0.3, z], [0.06, -0.66, z], [0.045, 0.045], 6, IRON);
    bar(o, [0.06, -0.66, z], [0.1, -0.92, z], [0.025, 0.025], 4, BRIGHT);
    box(o, [0.1, -0.86, s * S.w[1]], [0.05, 0.035, 0.06], FRAME);
    box(o, [-0.02, -0.3, s * S.w[1]], [0.05, 0.04, 0.055], FRAME);
  }
  bar(o, [x - 0.18, S.to + 0.1, 0.1], [x - 0.17, rod.to + 0.02, 0.08], [0.02, 0.02], 5, DARK);
  return o;
};

const foot = (lod: number) => {
  const o: number[] = [];
  const { pad } = LEG;
  const sole = -JOINTS.ankle[1];
  const fine = lod > 2;
  const flat = ([a, b]: readonly [number, number], y: number): Quad => [
    [-a, y, b],
    [a, y, b],
    [a, y, -b],
    [-a, y, -b],
  ];
  if (!lod) {
    wedge(o, flat(pad.sole, sole), flat(pad.top, sole + pad.h), FRAME, { but: [0, 1] });
    return o;
  }
  // Its sole square on the ground, then the slope up.
  wedge(o, flat(pad.sole, sole), flat(pad.sole, sole + 0.06), IRON, { foot: 1, but: [1] });
  const [a, b] = [flat(pad.sole, sole + 0.06), flat(pad.top, sole + pad.h)];
  wedge(o, a, b, FRAME, { bevel: fine ? 0.025 : 0, but: [0] });
  if (!fine) {
    return o;
  }
  box(o, [0, sole + 0.27, 0], [0.21, 0.07, 0.25], PLATE, { but: [0] });
  bar(o, [0, sole + 0.3, -0.3], [0, sole + 0.3, 0.3], [0.055, 0.055], 6, BRIGHT, true);
  for (const s of [-1, 1]) {
    // Ribs down its slopes, a bolted plate between them.
    for (const x of [-0.17, 0.17]) {
      const rib = (z: number, y0: number, y1: number): Quad => [
        [x - 0.025, sole + y0, s * z],
        [x + 0.025, sole + y0, s * z],
        [x + 0.025, sole + y1, s * z],
        [x - 0.025, sole + y1, s * z],
      ];
      wedge(o, rib(0.24, 0.2, 0.33), rib(0.59, 0.05, 0.11), PLATE, { but: [0, 2] });
    }
    const side: Quad = [
      [s * pad.sole[0], sole + 0.06, 0.4],
      [s * pad.sole[0], sole + 0.06, -0.4],
      [s * pad.top[0], sole + pad.h, -0.3],
      [s * pad.top[0], sole + pad.h, 0.3],
    ];
    plateOn(o, side, PLATE, {
      from: [0, sole, 0],
      t: 0.02,
      lod,
      seed: 261 + s,
      wear: 1,
      rivets: 0.2,
    });
  }
  return o;
};
