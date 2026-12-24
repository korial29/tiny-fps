import { afterEach, describe, expect, it } from 'vitest';
import { CUT } from '../../shared/types';
import { kit } from '../classes/kit';
import { STRIDE, cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { Verts } from '../verts';
import { FLOOR, SPARK_RING, floored } from './floor';
import { DISC_BANK } from './constants';
import { BOW, CRESCENT, TILT, WAVE, crescent, disc, far, ribbon, spun, vert } from './geometry';

/** vert(), disc(), far(), ribbon(), spun() and crescent() as they were at 396b6092, before they stopped allocating (2026-12-24): frozen, never edit. */
const oldVert = (out: Out, p: Vec3, [r, g, b]: number[]) => out.push(...p, 0, 1, 0, r, g, -2, b);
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

const oldSpun = (out: Out, p: Vec3, d: Vec3, spin: number) => {
  const flat = unit([d[0], 0, d[2]]);
  const side = unit(cross(flat, [0, 1, 0]));
  const [cb, sb] = [Math.cos(DISC_BANK), Math.sin(DISC_BANK)];
  const n: Vec3 = [side[0] * sb, cb, side[2] * sb];
  const e = unit(cross(n, side));
  const f = cross(n, e);
  const [c, s] = [Math.cos(spin), Math.sin(spin)];
  const x: Vec3 = [0, 1, 2].map(k => e[k] * c + f[k] * s) as Vec3;
  const y: Vec3 = [0, 1, 2].map(k => f[k] * c - e[k] * s) as Vec3;
  const v = kit.hunter.discVertices(1);
  for (let i = 0; i < v.length; i += STRIDE) {
    for (const [o, w] of [
      [i, 1],
      [i + 3, 0],
    ]) {
      out.push(...[0, 1, 2].map(k => w * p[k] + v[o] * x[k] + v[o + 1] * y[k] + v[o + 2] * n[k]));
    }
    out.push(...v.slice(i + 6, i + STRIDE));
  }
};
const oldRibbon = (
  out: Out,
  a: Vec3,
  b: Vec3,
  w: number,
  rgb: number[],
  eye: Vec3,
  lift: number,
  wb = w,
  lo = 1,
  s0 = 1,
) => {
  const d = sub(b, a);
  let s = cross(d, sub(a, eye));
  if (Math.hypot(...s) < 1e-6 * Math.hypot(...d)) {
    s = cross(d, [0, 1, 0]);
  }
  s = unit(s);
  const [p, q, r, t] = (
    [
      [a, w, 1],
      [a, w, -1],
      [b, wb, -1],
      [b, wb, 1],
    ] as [Vec3, number, number][]
  ).map(([c, k, side]) => {
    const to = unit(sub(eye, c));
    const wide = side * floored(k * oldFar(eye, c, lo), eye, c, s0);
    return c.map((v, i) => v + s[i] * wide + to[i] * lift) as Vec3;
  });
  for (const v of [p, q, r, p, r, t]) {
    oldVert(out, v, rgb);
  }
};
const oldCrescent = (out: Out, c: Vec3, d: Vec3, cut: number, eye: Vec3) => {
  const r = unit(cross(d, [0, 1, 0]));
  const u = cross(r, d);
  const t = cut == CUT.ARC_L ? -TILT : TILT;
  const ax = r.map((v, i) => v * Math.cos(t) + u[i] * Math.sin(t)) as Vec3;
  const bow = cross(ax, d).map(v => (cut == CUT.ARC_L ? v : -v)) as Vec3;
  const N = 6;
  for (const [back, k] of [
    [0, 1],
    [0.35, 0.55],
  ]) {
    const at = (j: number): Vec3 => {
      const a = (j / N) * BOW;
      return c.map(
        (v, i) =>
          v +
          (ax[i] * Math.sin(a) - bow[i] * (1 - Math.cos(a)) * 0.6) * CRESCENT * k -
          d[i] * ((1 - Math.cos(a)) * CRESCENT * 0.5 + back),
      ) as Vec3;
    };
    for (let j = -N; j < N; j++) {
      const w = (n: number) => 1 - (Math.abs(n) / N) ** 2 * 0.85;
      WAVE.forEach(([h, rgb], i) =>
        oldRibbon(
          out,
          at(j),
          at(j + 1),
          h * k * w(j),
          rgb.map(v => v * k),
          eye,
          0.02 * i,
          h * k * w(j + 1),
        ),
      );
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
  const v3 = (m: number): Vec3 => [
    (random() - 0.5) * m,
    (random() - 0.5) * m,
    (random() - 0.5) * m,
  ];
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

  for (const k of [0, 0.0004, 0.004, 0.05]) {
    it(`draws every ribbon, spun disc and crescent as before, floor ${k}`, () => {
      FLOOR.k = k;
      const cuts = [CUT.ARC_L, CUT.ARC_L + 1];
      for (let i = 0; i < 200; i++) {
        const big = random() < 0.5 ? 2 : 200;
        const [a, b, eye, d] = [v3(big), v3(big), v3(big), v3(2)];
        // Seen end on, and a flight straight up or down: the degenerate crosses.
        const end = i % 10 == 0;
        const bb: Vec3 = end ? [a[0], a[1], a[2] - 3] : b;
        const ee: Vec3 = end ? [a[0], a[1], a[2] + 5] : eye;
        const dd: Vec3 = i % 13 == 0 ? [0, i % 2 ? 1 : -1, 0] : d;
        const [w, wb, lift] = [random() * 0.1, random() * 0.1, random() * 0.03];
        const [lo, s0] = [random() < 0.5 ? 1 : random() * 2, random() < 0.5 ? 1 : random() * 4];
        const rgb = [random() * 3, random() * 3, random() * 3];
        const spin = (random() - 0.5) * 40;
        const pairs: [(o: Out) => void, (o: Out) => void][] = [
          [o => oldRibbon(o, a, bb, w, rgb, ee, lift), o => ribbon(o, a, bb, w, rgb, ee, lift)],
          [
            o => oldRibbon(o, a, bb, w, rgb, ee, lift, wb, lo, s0),
            o => ribbon(o, a, bb, w, rgb, ee, lift, wb, lo, s0),
          ],
          [o => oldSpun(o, a, dd, spin), o => spun(o, a, dd, spin)],
          [o => oldCrescent(o, a, dd, cuts[i % 2], ee), o => crescent(o, a, dd, cuts[i % 2], ee)],
        ];
        for (const [was, now] of pairs) {
          const [x, y]: number[][] = [[], []];
          was(x);
          now(y);
          same(y, x);
          const [vx, vy] = [new Verts(), new Verts()];
          oldVert(vx, a, rgb);
          vert(vy, a, rgb);
          was(vx);
          now(vy);
          same(vy.a.subarray(0, vy.length), vx.a.subarray(0, vx.length));
        }
      }
    });
  }
});
