// The flak shotgun's flat steel: plates with hard edges and bevels, worn bright at the ends.
import { sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import type { Paint } from '../loft';
import { brushed, worn } from './paint';
import { B, cross, quad } from './shape';

const steel = brushed(0, 0.041);

/** A flat face of corners `q` in order round it, turned toward `out`. */
const face = (out: Out, q: Vec3[], toward: Vec3, paint: Paint) => {
  const n = unit(cross(sub(q[2], q[0]), sub(q[3], q[1])));
  const d = n[0] * toward[0] + n[1] * toward[1] + n[2] * toward[2];
  quad(out, q, d < 0 ? [-n[0], -n[1], -n[2]] : n, paint);
};

/**
 * A plate lying along the gun's top, its outline symmetric about the middle: `rows` of [y, half
 * width, top] (Blender) from back to front, its sides down to `foot`. Its top edges are bevelled by
 * `b` (none at 0, for the levels further off), the two ends' worn bright.
 */
export const plate = (out: Out, rows: number[][], foot: number, b: number, paint = steel) => {
  const last = rows.length - 1;
  /** The side's corner of row `i` on the side `s`: 0 its foot, 1 under the bevel, 2 over it. */
  const p = (i: number, s: number, k: number): Vec3 => {
    const [y, w, z] = rows[i];
    return k == 2
      ? B(s * (w - b), y + (i ? (i == last ? -b : 0) : b), z)
      : B(s * w, y, k ? z - b : foot);
  };
  for (let i = 0; i < last; i++) {
    face(out, [p(i, -1, 2), p(i + 1, -1, 2), p(i + 1, 1, 2), p(i, 1, 2)], [0, 1, 0], paint);
    for (const s of [-1, 1]) {
      face(out, [p(i, s, 0), p(i + 1, s, 0), p(i + 1, s, 1), p(i, s, 1)], [s, 0.1, 0], paint);
      if (b) {
        face(out, [p(i, s, 1), p(i + 1, s, 1), p(i + 1, s, 2), p(i, s, 2)], [s, 1, 0], paint);
      }
    }
  }
  for (const [i, d] of [
    [0, 1],
    [last, -1],
  ]) {
    face(out, [p(i, -1, 0), p(i, 1, 0), p(i, 1, 1), p(i, -1, 1)], [0, 0.1, d], paint);
    if (b) {
      face(out, [p(i, -1, 1), p(i, 1, 1), p(i, 1, 2), p(i, -1, 2)], [0, 1, d], worn);
    }
  }
};
