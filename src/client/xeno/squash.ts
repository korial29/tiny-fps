// The xenomorph's own bone lengths on its chitin (rig.ts, 2026-12-09): the pieces on the chest and
// spine joints made for the man's trunk squashed down their joint's y (XENO_TRUNK), those on the
// thighs stretched along them (XENO_THIGH).
import { STRIDE, add } from '../mesh';
import type { Vec3 } from '../mesh';
import { XENO_TRUNK, turn } from '../rig';
import type { Quat } from '../rig';
import { room } from '../verts';
import type { Out } from '../verts';

/** Where a rigid piece rooted `y` up its joint goes on the shorter trunk: `at` moved down with it. */
export const lowered = (at: Vec3, q: Quat, y: number, k = XENO_TRUNK): Vec3 =>
  add(at, turn(q, [0, y * (k - 1), 0]));

/**
 * The vertices written to `o` from `from` on (made at `at`, turned `q`) scaled `k` (XENO_TRUNK
 * unless said) down the joint's y about `at`; the normals the other way.
 */
export const squash = (o: Out, from: number, at: Vec3, q: Quat, k = XENO_TRUNK) => {
  const a = room(o, 0);
  const iq: Quat = [-q[0], -q[1], -q[2], q[3]];
  for (let i = from; i < o.length; i += STRIDE) {
    const [x, y, z] = turn(iq, [a[i] - at[0], a[i + 1] - at[1], a[i + 2] - at[2]]);
    const p = turn(q, [x, y * k, z]);
    const [nx, ny, nz] = turn(iq, [a[i + 3], a[i + 4], a[i + 5]]);
    const l = Math.hypot(nx, ny / k, nz) || 1;
    const n = turn(q, [nx / l, ny / k / l, nz / l]);
    for (let d = 0; d < 3; d++) {
      a[i + d] = at[d] + p[d];
      a[i + 3 + d] = n[d];
    }
  }
};
