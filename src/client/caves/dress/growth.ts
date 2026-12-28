// What grows in the caves: mushrooms of four shapes, moss, roots, crystals.
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import { CUSHION } from '../rock/data';
import { across, add, crystal, glowing, matt, rocky, times, turned } from './shapes';
import type { Ring } from './shapes';
import type { Spot } from './spot';

/** A mushroom's cap from under its rim up over it: height and radius, shares of its own. */
const CAP = [
  [-0.02, 0.15],
  [-0.1, 0.8],
  [-0.06, 1],
  [0.35, 0.86],
  [0.75, 0.5],
  [1, 0],
] as const;
/** The four that stand, shares of their height: how wide the cap, how thick the stem, how high the cap. */
const KINDS = [
  { wide: 0.26, thick: 0.05, high: 0.42 },
  { wide: 0.46, thick: 0.06, high: 0.24 },
  { wide: 0.34, thick: 0.12, high: 0.34 },
  // A dome, for the groves.
  { wide: 0.4, thick: 0.09, high: 0.42 },
] as const;

/** A mushroom standing on `s`, `h` metres high: a tall bell, a broad flat cap or a round button; lit of `hue`. */
export const mushroom = (s: Spot, h: number, kind: number, hue?: Vec3) => {
  const { out, p, r } = s;
  const { wide, thick, high } = KINDS[kind];
  const lean = unit([s.n[0] * 0.5 + 0.35 * (r(1) - 0.5), 1, s.n[2] * 0.5 + 0.35 * (r(2) - 0.5)]);
  const top = add(add(p, lean, h * 0.72), [0, 1, 0], h * 0.06);
  turned(
    out,
    [
      [add(p, lean, -0.04), h * thick * 1.5],
      [add(p, lean, h * 0.36), h * thick],
      [top, h * thick * 0.8],
    ],
    5,
    hue ? glowing(times(hue, 0.1), times(hue, 0.42)) : matt(s.slot('bone'), s.l * 0.8, TEX.WALL),
    { seed: r(3) },
  );
  const sides = h > 0.25 ? 12 : 7;
  const rings = CAP.map(([y, k]): Ring => [add(top, lean, y * h * high), k * h * wide]);
  const o = { rough: 0.05, seed: r(4) * 6 };
  if (!hue) {
    turned(out, rings, sides, matt(s.slot('cap'), s.l, TEX.WALL), o);
    return;
  }
  // The gills and the rim shine; the skin over them is lit through, darker to its middle, with paler warts.
  turned(out, rings.slice(0, 3), sides, glowing(times(hue, 1.15), times(hue, 0.85)), o);
  turned(
    out,
    rings.slice(2),
    sides,
    (t, k) => {
      const wart = t > 0.2 && t < 0.8 && Math.round(k * sides) % 3 === 0 ? 0.3 : 0;
      const g = 0.62 * (1 - t) ** 1.6 + 0.1 + wart;
      return [hue[0] * g + 0.02, hue[1] * g, -2, hue[2] * g + 0.01];
    },
    o,
  );
};

/** A bracket fungus out of a wall, `w` wide: two or three shelves one over the other. */
export const shelf = (s: Spot, w: number, hue?: Vec3) => {
  const up: Vec3 = [0, 1, 0];
  const n = 2 + Math.floor(s.r(5) * 2);
  for (let i = 0; i < n; i++) {
    const r = w * (1 - 0.24 * i);
    const at = add(add(s.p, up, i * w * 0.75), s.n, r * 0.25);
    turned(
      s.out,
      [
        [add(at, up, -0.1 * r), r * 0.35],
        [add(at, up, -0.03 * r), r],
        [add(at, up, 0.08 * r), r * 0.92],
        [add(at, up, 0.24 * r), 0],
      ],
      9,
      hue ? glowing(times(hue, 0.95), times(hue, 0.25)) : matt(s.slot('cap'), s.l, TEX.WALL),
      { rough: 0.08, seed: s.r(6) + i },
    );
  }
};

/** Cushions of moss run together, over `r` metres; with `hue`, lit stalks stand in them. */
export const moss = (s: Spot, r: number, hue?: Vec3) => {
  const [a, b] = across(s.n);
  for (let i = 0; i < 5; i++) {
    const e = 6.28 * s.r(80 + i);
    const d = i ? r * (0.35 + 0.65 * s.r(86 + i)) : 0;
    const k = r * (i ? 0.2 + 0.22 * s.r(92 + i) : 0.45);
    const at = add(add(s.p, a, Math.cos(e) * d), b, Math.sin(e) * d);
    turned(
      s.out,
      [
        [add(at, s.n, -0.04), k],
        [add(at, s.n, k * 0.32), k * 0.72],
        [add(at, s.n, k * 0.5), 0],
      ],
      6,
      rocky(s.slot('moss'), s.l * (0.9 + 0.3 * s.r(98 + i)), CUSHION),
      { rough: 0.2, seed: e },
    );
  }
  if (!hue) {
    return;
  }
  for (let i = 0; i < 3; i++) {
    const [e, d] = [6.28 * s.r(8 + i), r * (0.2 + 0.7 * s.r(14 + i))];
    const at = add(add(s.p, a, Math.cos(e) * d), b, Math.sin(e) * d);
    const h = 0.06 + 0.09 * s.r(20 + i);
    turned(
      s.out,
      [
        [at, 0.012],
        [add(at, s.n, h), 0.02],
        [add(at, s.n, h + 0.03), 0],
      ],
      4,
      glowing(times(hue, 0.25), hue),
      { flat: true },
    );
  }
};

/** Roots hanging from a ceiling, up to `len` long, thin and bent. */
export const roots = (s: Spot, len: number) => {
  for (let i = 0; i < 3; i++) {
    const l = len * (0.5 + 0.5 * s.r(30 + i));
    const at = add(s.p, [s.r(33 + i) - 0.5, 0.08, s.r(36 + i) - 0.5], 0.4);
    const rings = [0, 0.3, 0.6, 1].map((t): Ring => [
      [
        at[0] + 0.16 * l * Math.sin(t * 5 + i * 2) * t,
        s.p[1] + 0.12 - t * l,
        at[2] + 0.16 * l * Math.cos(t * 4 + i) * t,
      ],
      0.026 * (1 - 0.75 * t),
    ]);
    turned(s.out, rings, 4, rocky(s.slot('root'), s.l), { seed: i });
  }
};

/** A cluster of crystals out of the rock, its tallest `h`. */
export const crystals = (s: Spot, h: number, hue: Vec3) => {
  const [a, b] = across(s.n);
  const n = 3 + Math.floor(s.r(40) * 4);
  for (let i = 0; i < n; i++) {
    const e = (6.28 * i) / n + s.r(41);
    const k = i ? 0.35 + 0.4 * s.r(42 + i) : 1;
    const side = add(times(a, Math.cos(e)), b, Math.sin(e));
    const out = add(s.n, [0, 1, 0], 0.35);
    const dir = unit(add(out, side, i ? 0.35 + 0.45 * s.r(50 + i) : 0.12));
    const wide = h * (0.075 + 0.04 * s.r(60 + i)) * (0.6 + 0.4 * k);
    crystal(s.out, add(s.p, side, i ? h * 0.12 : 0), dir, h * k, wide, hue, s.r(70 + i));
  }
};
