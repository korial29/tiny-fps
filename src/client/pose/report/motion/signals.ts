// A played move's solved poses (angles.ts's Solved) as one angle curve a joint: how far each rig
// joint's rotation, in its parent's frame (the pelvis in the world), is from its first frame's,
// along the axis it moves about most. Degrees, one number a frame.
import { inv } from '../../../body/constants';
import { PARENT, mul } from '../../../rig';
import type { Quat } from '../../../rig';
import type { Solved } from '../angles';
import { NAMES } from './data';

const D = 180 / Math.PI;

/** The rotation of joint `j` in its parent's frame (the world's for the root). */
const local = (s: Solved, j: number, parents: readonly number[]): Quat =>
  parents[j] < 0 ? s.rot[j] : mul(inv(s.rot[parents[j]]), s.rot[j]);

/** The rotation vector of `q`, degrees: its axis scaled by its angle, the short way round. */
const vector = ([x, y, z, w]: Quat): [number, number, number] => {
  const k = w < 0 ? -1 : 1;
  const s = Math.hypot(x, y, z);
  if (s < 1e-9) {
    return [0, 0, 0];
  }
  const a = (2 * Math.atan2(s, w * k) * D) / s;
  return [x * k * a, y * k * a, z * k * a];
};

/** The unit direction the 3-vectors vary along most (power iteration on their covariance). */
const principal = (v: [number, number, number][]): [number, number, number] => {
  const m = [0, 1, 2].map(i => v.reduce((a, p) => a + p[i], 0) / v.length);
  const c = [0, 1, 2].map(i =>
    [0, 1, 2].map(j => v.reduce((a, p) => a + (p[i] - m[i]) * (p[j] - m[j]), 0)),
  );
  let d = [1, 1, 1].map((x, i) => x + 0.1 * i);
  for (let k = 0; k < 40; k++) {
    const n = c.map(row => row.reduce((a, x, j) => a + x * d[j], 0));
    const l = Math.hypot(...n);
    if (l < 1e-12) {
      break;
    }
    d = n.map(x => x / l);
  }
  const l = Math.hypot(...d);
  return [d[0] / l, d[1] / l, d[2] / l];
};

/**
 * The curves of the frames' joints, by name (data.ts NAMES), and each joint's range: the most its
 * rotation strays from the first frame's or the middle one's, degrees, along the way it takes
 * (not only along its main axis).
 */
export const signals = (
  frames: Solved[],
  { names, parents }: { names: readonly string[]; parents: readonly number[] } = {
    names: NAMES,
    parents: PARENT,
  },
): { curves: Record<string, number[]>; ranges: Record<string, number> } => {
  const curves: Record<string, number[]> = {};
  const ranges: Record<string, number> = {};
  for (let j = 0; j < names.length; j++) {
    const qs = frames.map(f => local(f, j, parents));
    const away = (from: Quat) =>
      Math.max(
        ...qs.map(q => {
          const [x, y, z, w] = mul(inv(from), q);
          return 2 * Math.atan2(Math.hypot(x, y, z), Math.abs(w)) * D;
        }),
      );
    const v = qs.map(q => vector(mul(inv(qs[0]), q)));
    const d = principal(v);
    curves[names[j]] = v.map(p => p[0] * d[0] + p[1] * d[1] + p[2] * d[2]);
    ranges[names[j]] = Math.max(away(qs[0]), away(qs[Math.floor(qs.length / 2)]));
  }
  return { curves, ranges };
};
