// Pieces turned about an axis: a lathed profile, a ring (a torus) and a rod (a capsule cut flat),
// in the STRIDE format of mesh.ts. Moved from ninja/parts.ts (the ninja's weapons and armour); the
// harpoon's (hunter/harpoon/lathe.ts), the satellite's (station/satellite.ts) and the repeater's
// (hunter/repeater/model.ts) lathes are their own until their lots port them.
import { TAU } from '../../shared/physics';
import { DETAIL, basis, dress, place, segment, smooth, solid } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Lod } from './cache';
import { layer } from './emit';

/**
 * Appends the lathed `profile` ([radius, length] back to front, along -z from `at`, turned by
 * `axes` and scaled by `k`) in `rgb` on layer `l`: DETAIL[lod][0] + `more` sides round (a big round
 * shape seen close needs more).
 */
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

/** A capsule from `a` to `b`, `w` wide (or [across `side`, across the other way]), on layer `l`. */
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
