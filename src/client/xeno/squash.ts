// The xenomorph's shorter trunk on its chitin (XENO_TRUNK in rig.ts, 2026-12-09): the pieces on the
// chest and spine joints made for the man's trunk, squashed down their joint's y.
import { STRIDE, add } from '../mesh';
import type { Vec3 } from '../mesh';
import { XENO_TRUNK, turn } from '../rig';
import type { Quat } from '../rig';
import { room } from '../verts';
import type { Out } from '../verts';

/** Where a rigid piece rooted `y` up its joint goes on the shorter trunk: `at` moved down with it. */
export const lowered = (at: Vec3, q: Quat, y: number): Vec3 =>
  add(at, turn(q, [0, y * (XENO_TRUNK - 1), 0]));

/**
 * The vertices written to `o` from `from` on (made at `at`, turned `q`) squashed XENO_TRUNK down
 * the joint's y about `at`; the normals stretched back.
 */
export const squash = (o: Out, from: number, at: Vec3, q: Quat) => {
  const a = room(o, 0);
  const iq: Quat = [-q[0], -q[1], -q[2], q[3]];
  for (let i = from; i < o.length; i += STRIDE) {
    const [x, y, z] = turn(iq, [a[i] - at[0], a[i + 1] - at[1], a[i + 2] - at[2]]);
    const p = turn(q, [x, y * XENO_TRUNK, z]);
    const [nx, ny, nz] = turn(iq, [a[i + 3], a[i + 4], a[i + 5]]);
    const l = Math.hypot(nx, ny / XENO_TRUNK, nz) || 1;
    const n = turn(q, [nx / l, ny / XENO_TRUNK / l, nz / l]);
    for (let d = 0; d < 3; d++) {
      a[i + d] = at[d] + p[d];
      a[i + 3 + d] = n[d];
    }
  }
};
