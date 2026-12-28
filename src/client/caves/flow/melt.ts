// The shapes of stone that flowed as wax does: terraces, stands of candles, columns and skirts. Smooth, of the rock's
// own stone (rock/glsl.ts), darker in their pleats.
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { cross, sub, unit } from '../../mesh';
import type { Tint } from '../data';
import { add, times } from '../dress/shapes';
import type { Spot } from '../dress/spot';

const TAU = 2 * Math.PI;
/** A point of a sheet: its place, the way out of it roughly, and its light, a share of the spot's. */
type Point = readonly [p: Vec3, out: Vec3, light: number];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A smooth sheet through `at` over 0 to 1 each way. */
export const sheet = (
  s: Spot,
  at: (u: number, v: number) => Point,
  nu: number,
  nv: number,
  tint: Tint = 'pale',
) => {
  const g = Array.from({ length: nv + 1 }, (_, j) =>
    Array.from({ length: nu + 1 }, (__, i) => at(i / nu, j / nv)),
  );
  const slot = 2 * s.slot(tint);
  const closed = Math.hypot(...sub(g[1][0][0], g[1][nu][0])) < 1e-6;
  const c = g.map((row, j) =>
    row.map(([p, o, l], i) => {
      const [i0, i1] = closed
        ? [(i + nu - 1) % nu, (i % nu) + 1]
        : [Math.max(0, i - 1), Math.min(nu, i + 1)];
      const f = cross(
        sub(row[i1][0], row[i0][0]),
        sub(g[Math.min(nv, j + 1)][i][0], g[Math.max(0, j - 1)][i][0]),
      );
      const n = Math.hypot(...f) < 1e-7 ? unit(o) : unit(times(f, dot(f, o) < 0 ? -1 : 1));
      return [...p, ...n, 0, 0, TEX.ROCK, slot + Math.max(0, Math.min(1.9, s.l * l))];
    }),
  );
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const [a, b, d, e] = [c[j][i], c[j][i + 1], c[j + 1][i + 1], c[j + 1][i]];
      const f = cross(sub(g[j + 1][i + 1][0], g[j][i][0]), sub(g[j + 1][i][0], g[j][i + 1][0]));
      const turn = dot(f, g[j][i][1]) < 0;
      s.big.push(...(turn ? [a, d, b, a, e, d] : [a, b, d, a, d, e]).flat());
    }
  }
};

/** Rounds on the outside and creases between, as pleats of wax: 0 in a crease, 1 on a round. */
export const pleat = (x: number) => Math.abs(Math.sin(x)) ** 0.6;

/**
 * Along each terrace, from its foot to its lip: a share of its radius, of its height, how pleated. Widest at its foot
 * and round over its head, a pillow run over the one below; the other way it is a bowl, or a mushroom.
 */
const LIP = [
  [1.02, 0, 0.5],
  [1.04, 0.3, 1],
  [0.98, 0.68, 0.9],
  [0.88, 0.93, 0.5],
  [0.74, 1, 0.2],
];

/** Terraces one over another from the foot at `s`, `r` wide and `h` high, each run over the one below, pleated. */
export const tiers = (s: Spot, r: number, h: number, n: number) => {
  const rows = Array.from({ length: n }, (_, k) => LIP.map(c => [k, ...c])).flat();
  rows.push([n - 1, 0, 1.12, 0]);
  const ph = s.r(1) * TAU;
  sheet(
    s,
    (u, v) => {
      const [k, a, b, p] = rows[Math.round(v * (rows.length - 1))];
      const e = u * TAU;
      const [y0, y1] = [k / n, (k + 1) / n].map(t => h * t ** 0.85);
      const outline = 1 + 0.1 * Math.sin(2 * e + ph + k) + 0.07 * Math.sin(3 * e + 2 * k + ph);
      const m = pleat(e * (3 + ((n - k) >> 2)) + k * 1.3 + ph);
      const wide = r * (1 - (0.8 * k) / n) * outline * a * (1 - 0.34 * p * (1 - m));
      // Each a little back to the wall, its lip uneven.
      const back = -0.08 * r * k;
      const lip = b > 0.6 ? (0.18 * h * Math.sin(2 * e + k * 2)) / n : 0;
      const y = (k || b > 0 ? y0 + (y1 - y0) * b : -0.25) + lip;
      return [
        add(s.p, [Math.cos(e) * wide + s.n[0] * back, y, Math.sin(e) * wide + s.n[2] * back]),
        [Math.cos(e), b > 0.8 ? 1.5 : 0.2, Math.sin(e)],
        (0.5 + 0.55 * m * p + 0.65 * (1 - p)) * (b < 0.1 ? 0.7 : 1),
      ];
    },
    40,
    rows.length - 1,
  );
};

/** One candle from `at`: ribs down its side, rings where the drips stopped, a round head. */
const candle = (s: Spot, at: Vec3, r: number, h: number, seed: number) => {
  const m = 4 + (Math.floor(seed * 10) % 2);
  sheet(
    s,
    (u, k0) => {
      const e = u * TAU;
      // Its last rows close together, round its head.
      const a = Math.max(0, (k0 - 0.6) / 0.4) * (Math.PI / 2);
      const [v, round] = a ? [0.88 + 0.12 * Math.sin(a), Math.cos(a)] : [k0 * 1.4667, 1];
      const drip = 1 + 0.12 * Math.sin(v * 21 + seed * 9);
      const k = pleat((e * m) / 2 + seed * 6);
      const body = 0.24 + 0.62 * (1 - v) ** 1.2 + 0.35 * (1 - v) ** 7;
      const wide = r * body * round * drip * (0.64 + 0.36 * k);
      const lean = 0.06 * h * v * v;
      const way: Vec3 = [Math.cos(seed * 40) * lean, 0, Math.sin(seed * 40) * lean];
      return [
        add(add(at, way), [Math.cos(e) * wide, v * h - 0.12, Math.sin(e) * wide]),
        [Math.cos(e), v > 0.9 ? 1 : 0.15, Math.sin(e)],
        0.5 + 0.4 * k + 0.35 * v,
      ];
    },
    15,
    8,
  );
};

/** A stand of candles melted into one another, `r` wide, the tallest `h`, higher by the wall. */
export const candles = (s: Spot, r: number, h: number) => {
  tiers(s, r, 0.34 * h, 2);
  const n = 6 + Math.floor(3 * r);
  for (let i = 0; i < n; i++) {
    const d = r * 0.8 * Math.sqrt(i / n);
    const e = i * 2.4 + s.r(3) * TAU;
    const [x, z] = [Math.cos(e) * d, Math.sin(e) * d];
    const front = (x * s.n[0] + z * s.n[2]) / r;
    const share = 0.9 - 0.5 * (d / r) - 0.18 * front;
    const tall = h * (i ? share * (0.72 + 0.4 * s.r(10 + i)) : 1);
    const wide = r * (0.2 + 0.13 * s.r(30 + i)) + 0.05 * tall;
    candle(s, add(s.p, [x, 0, z]), wide, tall, s.r(50 + i));
  }
};

/** Melted stone round a pillar from the floor at `s` to the roof `h` over it, `wide` of it by the angle; flutes, wider at both ends. */
export const column = (s: Spot, h: number, wide: (e: number) => number, flare = 0.42) => {
  const ph = s.r(1) * TAU;
  sheet(
    s,
    (u, v) => {
      const e = u * TAU;
      const m = pleat(e * 5.5 + 1.1 * Math.sin(3 * v + ph) * Math.sin(e / 2) ** 2);
      const end = Math.abs(2 * v - 1);
      const ring = 0.05 * Math.sin(v * h * 4.3 + 0.8 * Math.sin(3 * e + ph));
      const w = wide(e) * (0.95 + flare * end ** (2 + 0.5 * h) + ring) * (0.8 + 0.24 * m);
      return [
        add(s.p, [Math.cos(e) * w, -0.2 + v * (h + 0.5), Math.sin(e) * w]),
        [Math.cos(e), 0, Math.sin(e)],
        0.5 + 0.6 * m,
      ];
    },
    36,
    Math.max(10, Math.min(24, Math.round(h * 2.2))),
  );
};

/** Down each fold of a skirt, from under the one above to its foot: a share of how much further out it is, of its height. */
const FOLD = [
  [0.1, 0.02],
  [0.72, 0.05],
  [1, 0.26],
  [1.05, 0.72],
  [1, 0.98],
];
/** Metres of a block's side to a fold. */
const FOLDS = 1.15;

/**
 * Wax run over the rim of a block whose edge is `edge` metres from `s` by the angle, down its side to the floor `h` under
 * it, in folds one over the next, each pleated its own way (2026-12-29: in one fall, it was a smooth tub).
 */
export const skirt = (s: Spot, edge: (e: number) => number, h: number) => {
  const ph = s.r(1) * TAU;
  const n = Math.max(2, Math.round(h / FOLDS));
  const rows = [
    [0, -0.81, 0, 0],
    [0, -0.4, 0, 0],
    ...Array.from({ length: n }, (_, k) => FOLD.map(([a, b]) => [k, a, b, 1])).flat(),
  ];
  sheet(
    s,
    (u, v) => {
      const [k, a, b, side] = rows[Math.round(v * (rows.length - 1))];
      const e = u * TAU;
      const wave = 1 + 0.4 * Math.sin(3 * e + ph + 0.9 * k) + 0.25 * Math.sin(7 * e + k);
      const m = pleat(e * (4 + (k % 3)) + 1.3 * k + 0.7 * Math.sin(2 * e + ph));
      // Thin at first and spread at its foot, as a candle's: the other way it is a mushroom.
      const out = (t: number) => 0.95 * t ** 1.4 * Math.max(0.45, wave);
      const over = out(k / n) + (out((k + 1) / n) - out(k / n)) * a + 0.24 * a * (m - 0.35);
      // Each fold ends lower on a pleat than between two.
      const hang = 0.3 * b * (m - 0.6) * Math.min(1, h / 3);
      const y = -0.1 - ((k + b) / n) * (h + 0.2) - (k + 1 < n ? hang : 0);
      return [
        add(s.p, [
          Math.cos(e) * (edge(e) + (side ? over : a)),
          side ? y : -0.1,
          Math.sin(e) * (edge(e) + (side ? over : a)),
        ]),
        [Math.cos(e), b < 0.1 ? 1 : 0, Math.sin(e)],
        (0.55 + 0.6 * m) * (b > 0.9 ? 0.7 : 1),
      ];
    },
    44,
    rows.length - 1,
  );
};

const RIM = [
  [1.34, -0.12],
  [1.16, 0.05],
  [1.04, 0.09],
  [0.94, 0.02],
];
/** A pool that glows in a basin of stone, `r` wide: brightest by its rim. */
export const basin = (s: Spot, r: number, hue: Vec3) => {
  const ph = s.r(1) * TAU;
  const edge = (e: number) => r * (1 + 0.14 * Math.sin(2 * e + ph) + 0.07 * Math.sin(5 * e + ph));
  sheet(
    s,
    (u, v) => {
      const e = u * TAU;
      const [a, y] = RIM[Math.round(v * 3)];
      const w = edge(e) * a;
      return [add(s.p, [Math.cos(e) * w, y, Math.sin(e) * w]), [Math.cos(e), 1, Math.sin(e)], 1.1];
    },
    24,
    3,
  );
  const [ring, lit] = [
    [1, 0.8, 0.45, 0],
    [1.15, 0.7, 0.42, 0.34],
  ];
  const at = (i: number, j: number): number[] => {
    const e = (TAU * i) / 24;
    const w = edge(e) * ring[j];
    const k = lit[j] * (1 + 0.15 * Math.sin(3 * e + j * 2));
    const white = j ? 0 : 0.25;
    const p = add(s.p, [Math.cos(e) * w, 0.05, Math.sin(e) * w]);
    return [...p, 0, 1, 0, hue[0] * k + white, hue[1] * k + white, -2, hue[2] * k + white];
  };
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 3; j++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      s.big.push(...a, ...c, ...b, ...a, ...d, ...c);
    }
  }
};
