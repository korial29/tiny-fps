// The crawler's pieces (model.ts, grip.ts): ellipsoids in a frame of its own and tapered limbs
// through points, of the kit's capsules (mesh.ts solid(), place(), segment()).
import { MOTTLED, STRIDE, place, segment, solid } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';

/** A frame: its origin, right, up and forward (world, unit), and a scale. */
export interface Frame {
  o: Vec3;
  r: Vec3;
  u: Vec3;
  f: Vec3;
  k: number;
}

/** The point [x right, y up, z ahead] of the frame `F`, in the world. */
export const pt = (F: Frame, p: readonly number[]): Vec3 => [
  F.o[0] + F.k * (F.r[0] * p[0] + F.u[0] * p[1] + F.f[0] * p[2]),
  F.o[1] + F.k * (F.r[1] * p[0] + F.u[1] * p[1] + F.f[1] * p[2]),
  F.o[2] + F.k * (F.r[2] * p[0] + F.u[2] * p[1] + F.f[2] * p[2]),
];

const ID: [Vec3, Vec3, Vec3] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/**
 * An ellipsoid at `c` of the frame `F`, half sizes [across, up, along], pitched `tilt` radians nose
 * up, in `rgb`.
 */
export const egg = (
  v: Out,
  lod: number,
  F: Frame,
  c: readonly number[],
  half: readonly number[],
  rgb: number[],
  tilt = 0,
) => {
  const [s, co] = [Math.sin(tilt), Math.cos(tilt)];
  const u: Vec3 = [F.u[0] * co - F.f[0] * s, F.u[1] * co - F.f[1] * s, F.u[2] * co - F.f[2] * s];
  const f: Vec3 = [F.f[0] * co + F.u[0] * s, F.f[1] * co + F.u[1] * s, F.f[2] * co + F.u[2] * s];
  const k: Vec3 = [half[0] * F.k, half[1] * F.k, half[2] * F.k];
  place(v, solid(lod, 0, [1]), pt(F, c), [F.r, u, f], [0, 0, 0], k, rgb);
};

/** The share of a level's rings a leg's piece gets at each end: the next piece and its joint's ring cover it. */
const ENDS: [number, number] = [0.5, 0.5];
/** The tail's, thick and seen close over the crown: round. */
const ROUND: [number, number] = [1, 1];

/**
 * A limb through the world points `pts`, its radius `radii` at each, times `k`, each piece `swell`
 * thicker at its middle; with `rib`, a ring a little wider at each inner joint in that colour. From
 * the point `hook` on it is a claw, in `claw`.
 */
export const limb = (
  v: Out,
  lod: number,
  pts: readonly Vec3[],
  radii: readonly number[],
  k: number,
  rgb: number[],
  rib?: number[],
  swell = 1,
  hook = Infinity,
  claw = rgb,
) => {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [a, b] = [radii[i], radii[i + 1]];
    const flesh = i < hook;
    const along = swell === 1 || !flesh ? [a, b] : [a, ((a + b) / 2) * swell, b];
    segment(
      v,
      solid(lod, 1, along, swell === 1 ? ROUND : ENDS),
      pts[i],
      pts[i + 1],
      [0, 1, 0],
      1,
      k,
      flesh ? rgb : claw,
    );
    if (rib && i) {
      place(v, solid(lod, 0, [1]), pts[i], ID, [0, 0, 0], a * 1.25 * k, rib);
    }
  }
};

/** Puts the vertices of `v` from the float `from` on in the glossy layer: wet. */
export const wet = (v: Out, from: number) => {
  const a = room(v, 0);
  for (let i = from + 8; i < v.length; i += STRIDE) {
    a[i] = MOTTLED;
  }
};
