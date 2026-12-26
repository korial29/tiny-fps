// A rounded body along an axis (the hull, a thigh, a forearm) and the armour plates that follow it: a
// plate is an outline in degrees round it and metres along it, so it keeps the body's curve.
import { add, cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { TAU } from '../../shared/physics';
import { along } from '../shape/vec';
import { slopes } from '../shape/normal';
import { curve, loft, plate } from './forge';
import type { Ink, Lay, Outline, PlateSize } from './forge';

/** How thick it is along it: metres from `at`, half its width, its reach ahead and behind. */
export type Station = readonly [t: number, side: number, ahead: number, behind: number];
/** A hollow in it: the middle (degrees round, metres along), half its size each way, metres deep. */
export type Pit = readonly [deg: number, t: number, wide: number, high: number, deep: number];
export interface Barrel {
  at: Vec3;
  /** Its axis; the way of 0 degrees round it. 90 degrees is x. */
  dir: Vec3;
  front: Vec3;
  /** 2 is round, more is squarer. */
  square: number;
  stations: readonly Station[];
  pits?: readonly Pit[];
}
/** The point of a body at `a` radians round, `t` metres along, `h` off its skin. */
export type Hide = (a: number, t: number, h?: number) => Vec3;

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

export const hideOf = (b: Barrel, hollow = false): Hide => {
  const d = unit(b.dir);
  const side = unit(cross(d, b.front));
  const right: Vec3 = side[0] < 0 ? [-side[0], -side[1], -side[2]] : side;
  const f = unit(b.front);
  const S = b.stations;
  const skin = (a: number, t: number): Vec3 => {
    let i = 0;
    while (i < S.length - 2 && t > S[i + 1][0]) {
      i++;
    }
    const [, w, ahead, behind] = curve(
      S,
      i + Math.min(1, Math.max(0, (t - S[i][0]) / (S[i + 1][0] - S[i][0]))),
    );
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const n = b.square;
    let r = (Math.abs(s / w) ** n + Math.abs(c / (c > 0 ? ahead : behind)) ** n) ** (-1 / n);
    if (hollow) {
      for (const [deg, at, wide, high, deep] of b.pits ?? []) {
        const x =
          (Math.atan2(Math.sin(a - (deg * TAU) / 360), Math.cos(a - (deg * TAU) / 360)) * r) / wide;
        r -= deep * smooth((1.15 - Math.hypot(x, (t - at) / high)) / 0.3);
      }
    }
    return along(along(along(b.at, d, t), right, r * s), f, r * c);
  };
  return (a, t, h = 0) => {
    const p = skin(a, t);
    if (!h) {
      return p;
    }
    const n = unit(slopes(skin, a, t, 0.01));
    const out = along(along([0, 0, 0], right, Math.sin(a)), f, Math.cos(a));
    const way = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -h : h;
    return along(p, n, way);
  };
};

/** The body itself: `sides` round, `rows` along. */
export const hull = (
  out: number[],
  b: Barrel,
  sides: number,
  rows: number,
  ink: Ink,
  caps = [1, 1],
) => {
  const hide = hideOf(b, true);
  const [a, z] = [b.stations[0][0], b.stations[b.stations.length - 1][0]];
  loft(
    out,
    Array.from({ length: rows + 1 }, (_, i) =>
      Array.from({ length: sides }, (_, k) =>
        hide(((k + 0.5) * TAU) / sides, a + ((z - a) * i) / rows),
      ),
    ),
    ink,
    caps,
  );
};

/** The surface of `hide` round [deg, t], in metres round it and along it. */
export const layOn = (hide: Hide, deg: number, t: number): Lay => {
  const a = (deg * TAU) / 360;
  const [p, q] = [hide(a - 0.05, t), hide(a + 0.05, t)];
  const R = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 0.1;
  return (u, v, h) => hide(a + u / R, t + v, h);
};

/** An armour plate of the outline `q`, [degrees round, metres along] each corner. */
export const armour = (out: number[], hide: Hide, q: Outline, s: PlateSize, ink: Ink) => {
  const mid = [0, 1].map(k => q.reduce((x, p) => x + p[k], 0) / q.length);
  // Metres round it at the plate's own middle, on the mean of its width: bevels keep their size.
  const [lo, hi] = [Math.min(...q.map(p => p[0])), Math.max(...q.map(p => p[0]))];
  let arc = 0;
  for (let i = 0; i < 8; i++) {
    const [p, r] = [0, 1].map(j => hide(((lo + ((hi - lo) * (i + j)) / 8) * TAU) / 360, mid[1]));
    arc += Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]);
  }
  const k = arc / (hi - lo);
  const o = q.map(([d, t]) => [(d - mid[0]) * k, t - mid[1]] as const);
  const area = o.reduce((x, [a, c], i) => {
    const [e, g] = o[(i + 1) % o.length];
    return x + a * g - e * c;
  }, 0);
  plate(
    out,
    (u, v, h) => hide(((mid[0] + u / k) * TAU) / 360, mid[1] + v, h),
    area < 0 ? [...o].reverse() : o,
    s,
    ink,
  );
};

/** A place on a body: degrees round it, metres along it, off it. */
export const spot = (hide: Hide, deg: number, t: number, h = 0): Vec3 =>
  add(hide((deg * TAU) / 360, t, h), [0, 0, 0]);
