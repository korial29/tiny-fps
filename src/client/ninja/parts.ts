// What the ninja's weapons are built from (ninja/arms.ts, ninja/bow.ts): their level of detail,
// colours, and the round pieces they are made of, each weapon built once per level (once()).
import { TAU } from '../../shared/physics';
import { DETAIL, STRIDE, basis, dress, place, segment, smooth, solid } from '../mesh';
import type { Vec3 } from '../mesh';

export type Lod = 0 | 1 | 2;

/** Steel, dark iron, lacquer, bamboo, cord, feather. */
export const NINJA_STEEL = [0.62, 0.64, 0.68];
export const NINJA_IRON = [0.2, 0.21, 0.23];
export const LACQUER = [0.3, 0.05, 0.04];
export const BAMBOO = [0.66, 0.58, 0.33];
export const CORD = [0.16, 0.05, 0.05];
export const FEATHER = [0.85, 0.83, 0.78];

export const scale = (v: Vec3, k: number): Vec3 => [v[0] * k, v[1] * k, v[2] * k];

/** Sets the layer of the vertices of `v` from the float `from` on (place() keeps the source's). */
export const layer = (v: number[], from: number, l: number) => {
  for (let i = from + 8; i < v.length; i += STRIDE) {
    v[i] = l;
  }
};

/** Appends a lathed profile ([radius, length] back to front, along -z from `at`), in `rgb` and `l`. */
export const lathe = (
  out: number[],
  profile: [number, number][],
  lod: Lod,
  at: Vec3,
  rgb: number[],
  l = -1,
  axes = basis(0, 0),
  k: number | Vec3 = 1,
  /** Sides round, past the level's: a big round shape seen close needs more. */
  more = 2,
) => {
  const from = out.length;
  place(out, dress(smooth(profile, DETAIL[lod][0] + more), [1, 1, 1]), at, axes, [0, 0, 0], k, rgb);
  layer(out, from, l);
};

/** A ring (a torus) of radius `R` and thickness `r` round the axis forward of `axes`, at `at`. */
export const ring = (
  out: number[],
  R: number,
  r: number,
  lod: Lod,
  at: Vec3,
  axes: [Vec3, Vec3, Vec3],
  rgb: number[],
  l = -1,
) => {
  const n = 4 + 2 * lod;
  // The tube's section, round it the other way from smooth()'s profile, so its normals face out.
  const section = Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const a = (-i * TAU) / n;
    return [R + r * Math.cos(a), r * Math.sin(a)];
  });
  lathe(out, section, lod, at, rgb, l, axes);
};

/** A capsule from `a` to `b`, `w` wide (or [across `side`, across the other way]). */
export const rod = (
  out: number[],
  lod: Lod,
  a: Vec3,
  b: Vec3,
  side: Vec3,
  w: number | [number, number],
  rgb: number[],
  l = -1,
  radii = [1, 1],
) => {
  const from = out.length;
  // Cut flat at both ends: a round end would be stretched with the rod, past its ends.
  segment(out, solid(lod, 1, radii, [0, 0]), a, b, side, 1, w, rgb);
  layer(out, from, l);
};

const built = new Map<string, number[]>();
export const once = (key: string, make: () => number[]) => {
  let v = built.get(key);
  if (!v) {
    built.set(key, (v = make()));
  }
  return v;
};
