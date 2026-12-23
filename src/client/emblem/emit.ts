// Writing the emblems' flat pieces into a mesh, each wound to face its normal under any turn.
import type { Vec3 } from '../mesh';
import { against, vertex } from '../shape/emit';

/** A flat convex piece of one colour facing n; `layer` -1 for matte paint, -2 for a light. */
export const piece = (out: number[], at: Vec3[], n: Vec3, rgb: number[], layer = -1) => {
  const q = against(at[0], at[1], at[2], n) ? [...at].reverse() : at;
  for (let k = 1; k < q.length - 1; k++) {
    for (const p of [q[0], q[k], q[k + 1]]) {
      vertex(out, p, n, rgb, layer);
    }
  }
};
