import { afterEach, describe, expect, it } from 'vitest';
import { cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { Verts } from '../verts';
import { FLOOR, SPARK_RING, floored } from './floor';
import { disc, far, vert } from './geometry';

/** vert(), disc() and far() as they were at 396b6092, before they stopped allocating (2026-12-24): frozen, never edit. */
const oldVert = (out: Out, p: Vec3, [r, g, b]: number[]) =>
  out.push(...p, 0, 1, 0, r, g, -2, b);
const oldFar = (eye: Vec3, c: Vec3, lo: number) =>
  Math.min(Math.max(Math.hypot(...sub(eye, c)) / 5, lo), 2.5);
const oldDisc = (
  out: Out,
  c: Vec3,
  r: number,
  rgb: number[],
  eye: Vec3,
  lift = 0,
  n = 8,
  lo = 0.1,
  least = 1.5,
) => {
  const to = sub(c, eye);
  const s = unit(cross(to, [0, 1, 0]));
  const u = unit(cross(s, to));
  const k = floored(r * oldFar(eye, c, lo), eye, c, least);
  const l = unit(to).map((v, i) => c[i] - v * lift) as Vec3;
  const rim = (i: number): Vec3 => {
    const [x, y] = [Math.cos((i * 2 * Math.PI) / n) * k, Math.sin((i * 2 * Math.PI) / n) * k];
    return [0, 1, 2].map(j => l[j] + s[j] * x + u[j] * y) as Vec3;
  };
  for (let i = 0; i < n; i++) {
    for (const v of [l, rim(i), rim(i + 1)]) {
      oldVert(out, v, rgb);
    }
  }
};

/** A seeded spread of numbers, so that the cases stay the same from run to run. */
const rng = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

/** Every number the same, bit for bit (Object.is tells 0 from -0 and matches NaN). */
const same = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i], b[i])) {
      throw new Error(`float ${i}: ${a[i]} != ${b[i]}`);
    }
  }
};

describe('vert() and disc() without garbage', () => {
  afterEach(() => {
    FLOOR.k = 0;
  });
  const random = rng(7);
  const v3 = (m: number): Vec3 => [(random() - 0.5) * m, (random() - 0.5) * m, (random() - 0.5) * m];
  type Case = [Vec3, number, number[], Vec3, number?, number?, number?, number?];
  const cases: Case[] = [
    // The eye straight above or below, on the disc, and at its middle: the degenerate crosses.
    [[0, 0, 0], 0.1, [1, 1, 1], [0, 5, 0]],
    [[0, 0, 0], 0.1, [1, 1, 1], [0, -5, 0], 0.02],
    [[1, 2, 3], 0.05, [2, 1, 0.5], [1, 2, 3]],
    [[-0, 0, -0], 0.05, [1, 0, 0], [0, 0, 0], 0.03, 6],
    [[0, 0, -40], 0, [0.2, 0.6, 1], [0, 0, 0], 0, 6, 1, SPARK_RING],
    [[0, 0, -40], 0.02, [1, 1, 1], [0, 0, 0], 0, 4, 0.1, 1.5],
    [[3, 1, -2], 0.09, [1, 1, 1], [0, 1.6, 0], 0.02, 2.5],
  ];
  for (let i = 0; i < 300; i++) {
    const big = random() < 0.5 ? 2 : 200;
    cases.push([
      v3(big),
      random() * 0.3,
      [random() * 3, random() * 3, random() * 3],
      v3(big),
      random() < 0.3 ? 0 : random() * 0.05,
      [3, 4, 6, 8, 12][Math.floor(random() * 5)],
      random() < 0.5 ? 0.1 : random() * 2,
      random() < 0.5 ? 1.5 : random() * 4,
    ]);
  }

  for (const k of [0, 0.0004, 0.004, 0.05]) {
    it(`draws every vertex as before, floor ${k}`, () => {
      FLOOR.k = k;
      for (const [c, r, rgb, eye, ...rest] of cases) {
        const [lift, n, lo, least] = rest;
        const was: number[] = [];
        const now: number[] = [];
        oldDisc(was, c, r, rgb, eye, lift, n, lo, least);
        disc(now, c, r, rgb, eye, lift, n, lo, least);
        same(now, was);
        // Into the frame's Verts too, after something else, and with the defaults.
        const [vw, vn] = [new Verts(), new Verts()];
        oldVert(vw, c, rgb);
        vert(vn, c, rgb);
        oldDisc(vw, c, r, rgb, eye);
        disc(vn, c, r, rgb, eye);
        same(vn.a.subarray(0, vn.length), vw.a.subarray(0, vw.length));
        expect(Object.is(far(eye, c, lo ?? 0.1), oldFar(eye, c, lo ?? 0.1))).toBe(true);
      }
    });
  }
});
