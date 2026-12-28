// What the caves' dwellers left: bones, claw marks, webs, a dead marine's things.
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import { frame, rod, slab } from '../../yard/kit';
import { across, add, matt, times, turned } from './shapes';
import type { Ring } from './shapes';
import type { Spot } from './spot';

/** A long bone lying at `at` along `d`. */
const bone = (s: Spot, at: Vec3, d: Vec3, len: number) => {
  const rings = [
    [0, 0.022],
    [0.06, 0.034],
    [0.16, 0.015],
    [0.84, 0.015],
    [0.94, 0.036],
    [1, 0.02],
  ].map(([t, r]): Ring => [add(at, d, (t - 0.5) * len), r * (len / 0.4)]);
  turned(s.out, rings, 5, matt(s.slot('bone'), s.l, TEX.WALL));
};

/** A cage of ribs lying at `s`, `e` the way it lies. */
const ribs = (s: Spot, e: number) => {
  const [ax, az] = [Math.cos(e), Math.sin(e)];
  for (let i = 0; i < 4; i++) {
    const c = add(s.p, [ax, 0, az], i * 0.09 - 0.13);
    const rings = [0, 0.25, 0.5, 0.75, 1].map((t): Ring => [
      [
        c[0] - az * 0.17 * Math.cos(t * 2.7),
        c[1] + 0.02 + 0.19 * Math.sin(t * 2.7),
        c[2] + ax * 0.17 * Math.cos(t * 2.7),
      ],
      0.013 * (1.2 - 0.5 * t),
    ]);
    turned(s.out, rings, 4, matt(s.slot('bone'), s.l, TEX.WALL));
  }
};

const skull = (s: Spot) => {
  const at = add(s.p, [0.24 * s.r(14), 0, -0.24 * s.r(15)]);
  const rings = [
    [-0.02, 0.05],
    [0.05, 0.085],
    [0.13, 0.088],
    [0.19, 0.05],
    [0.21, 0],
  ].map(([y, r]): Ring => [add(at, [0, y, 0]), r]);
  turned(s.out, rings, 8, matt(s.slot('bone'), s.l, TEX.WALL));
};

/** What is left of someone: a few bones, now and then a cage of ribs or a skull. */
export const bones = (s: Spot) => {
  const n = 2 + Math.floor(s.r(1) * 3);
  for (let i = 0; i < n; i++) {
    const e = 6.28 * s.r(2 + i);
    const at = add(s.p, [0.35 * Math.cos(e * 3), 0.03, 0.35 * Math.sin(e * 3)]);
    bone(s, at, unit([Math.cos(e), 0.08, Math.sin(e)]), 0.26 + 0.2 * s.r(8 + i));
  }
  if (s.r(12) > 0.55) {
    ribs(s, 6.28 * s.r(13));
  } else if (s.r(12) > 0.2) {
    skull(s);
  }
};

/** Four gashes down a wall, dark in the pale rock they broke. */
export const claws = (s: Spot) => {
  const [a, b] = across(s.n);
  const tilt = 0.5 * (s.r(1) - 0.5);
  const down = unit(add(times(b, b[1] > 0 ? -1 : 1), a, tilt));
  const side = unit(add(a, down, -(a[0] * down[0] + a[1] * down[1] + a[2] * down[2])));
  for (let i = 0; i < 4; i++) {
    const len = 0.4 + 0.3 * s.r(2 + i) - 0.06 * Math.abs(i - 1.5);
    const o = add(s.p, side, (i - 1.5) * 0.09);
    for (const [w, h, tint, light] of [
      [0.03, 0.02, 'pale', s.l],
      [0.016, 0.042, 'dark', 0],
    ] as const) {
      const rings = [0, 0.2, 0.7, 1].map((t, k): Ring => [
        add(add(o, down, (t - 0.5) * len), s.n, h),
        w * [0.2, 1, 0.7, 0][k],
      ]);
      turned(s.out, rings, 4, matt(s.slot(tint), light, TEX.WALL));
    }
  }
};

/** A web in a corner, `r` wide: threads from its middle, rounds between them that sag. */
export const web = (s: Spot, r: number) => {
  const [a, b] = across(s.n);
  const coat = matt(s.slot('web'), s.l * 0.9, TEX.WALL);
  const line = (p: Vec3, q: Vec3) =>
    turned(
      s.out,
      [
        [p, 0.006],
        [q, 0.006],
      ],
      3,
      coat,
    );
  const at = (i: number, t: number): Vec3 => {
    const e = 0.2 + i * 0.52;
    const d = r * t * (0.8 + 0.3 * s.r(20 + i));
    const p = add(add(s.p, a, Math.cos(e) * d), b, Math.sin(e) * d);
    return add(p, s.n, 0.05 + 0.25 * r * t * (1 - t));
  };
  for (let i = 0; i < 6; i++) {
    line(at(i, 0), at(i, 0.6));
    line(at(i, 0.6), at(i, 1));
    for (const t of i < 5 ? [0.3, 0.55, 0.8] : []) {
      const [p, q] = [at(i, t), at(i + 1, t)];
      const m = add(times(add(p, q), 0.5), [0, -0.04 * t, 0]);
      line(p, m);
      line(m, q);
    }
  }
};

/** A dead marine's things round where he lies: magazines, his helmet, spent cases. */
export const kit = (s: Spot) => {
  const ink = (tint: 'dark' | 'cap', to?: (p: Vec3) => Vec3) => ({
    out: s.out,
    tex: TEX.PAINT,
    w: 2 * s.slot(tint) + s.l,
    to,
  });
  const at = (i: number, d: number): Vec3 => {
    const e = 6.28 * s.r(i);
    return add(s.p, [Math.cos(e) * d, 0.02, Math.sin(e) * d]);
  };
  for (let i = 0; i < 3; i++) {
    const to = frame(at(1 + i, 0.6 + 0.4 * s.r(5 + i)), 6 * s.r(9 + i));
    slab(ink('dark', to), [-0.035, 0, -0.1], [0.035, 0.04, 0.1], 0.01);
  }
  const h = at(13, 0.85);
  const rings = [
    [0, 0.15],
    [0.07, 0.155],
    [0.14, 0.12],
    [0.18, 0],
  ].map(([y, r]): Ring => [add(h, [y * 0.15, y, 0]), r]);
  turned(s.out, rings, 9, matt(s.slot('cloth'), s.l * 1.3, TEX.PAINT));
  for (let i = 0; i < 9; i++) {
    const p = at(20 + i, 0.4 + 0.9 * s.r(30 + i));
    const e = 6.28 * s.r(40 + i);
    rod(ink('cap'), p, add(p, [Math.cos(e), 0, Math.sin(e)], 0.045), 0.008, 5);
  }
};
