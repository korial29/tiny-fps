// The helpers of the skin tests (src/client/skin/): the jacket colour and its palette, the skin
// drawn at a pose, and the readers of its vertices, edges and face corners.
import { STRIDE } from '../src/client/mesh';
import type { Vec3 } from '../src/client/mesh';
import { rest, solve } from '../src/client/rig';
import type { Pose, Quat } from '../src/client/rig';
import { body, skin } from '../src/client/skin/pose';
import { palette } from '../src/client/skin/head';
import { KIND } from '../src/client/face/features';

export const JACKET = [0.1, 0.8, 0.2];
export const [, TRIM, PANTS, FLESH, HAIR, UPPER, SOLE, GLOVE] = palette(JACKET);
export const same = (a: ArrayLike<number>, b: number[]) => b.every((v, i) => a[i] === v);

/** The skin drawn at a pose: the vertices, and the same triangles' vertices in the rest pose. */
export const draw = (lod: number, pose: Pose = rest(), colors = palette(JACKET)) => {
  const out: number[] = [];
  skin(out, body(lod), solve(pose), colors);
  return out;
};
export const at = (v: number[], i: number): Vec3 => [
  v[i * STRIDE],
  v[i * STRIDE + 1],
  v[i * STRIDE + 2],
];
export const bend = (j: number, q: Quat, p = rest()) => {
  p.rot[j] = q;
  return p;
};
export const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const edges = (v: number[]) => {
  const e: number[] = [];
  for (let t = 0; t < v.length / STRIDE; t += 3) {
    e.push(
      dist(at(v, t), at(v, t + 1)),
      dist(at(v, t + 1), at(v, t + 2)),
      dist(at(v, t + 2), at(v, t)),
    );
  }
  return e;
};

/** Whether vertex k is of a piece of the face laid on the head (an eye, a lid, a far mark): those are open sheets. */
export const piece = (s: { g: Uint8Array }, k: number) => s.g[k] > KIND.HEAD && s.g[k] != KIND.EAR;
/** Each corner of the skin `s` as [x, y, z] of its rest vertex, for those whose colour is mostly one of `col`. */
export const corners = (s: ReturnType<typeof body>, ...col: number[]) =>
  [...s.t]
    .filter((_, i) => col.includes(s.cm[i] > 0.5 ? s.c2[i] : s.c[i]))
    .map(k => [s.v[k * 6], s.v[k * 6 + 1], s.v[k * 6 + 2]]);
/** The palette's regions the face's tests name. */
export const [FLESH_, WHITE_, IRIS_, LIP_, BROW_, STUBBLE_, CAP_, PUPIL_, LASH_] = [
  3, 8, 9, 10, 12, 13, 20, 21, 22,
];
/** Each vertex of the skin `s` posed by `pose`, by its index in the rest mesh. */
export const posed = (s: ReturnType<typeof body>, pose: Pose) => {
  const out: number[] = [];
  skin(out, s, solve(pose), palette(JACKET));
  const first = new Map<number, number>();
  s.t.forEach((k, i) => first.has(k) || first.set(k, i));
  return (k: number) => at(out, first.get(k)!);
};
