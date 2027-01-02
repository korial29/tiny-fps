// The landing's rock without the points nobody sees: where its relief is flat, fewer profiles.
import { clamp } from '../../../shared/maths/clamp';
import type { Vec3 } from '../../mesh';
import { lerp } from '../../shape/vec';

/**
 * `rings` without those the surface does not need: each run of them that stays within `off` m of straight from
 * one kept to the next, `most` rings at most. They follow one another along `axis`. Those by the first and the last are kept.
 */
export const thinned = (rings: Vec3[][], off: number, axis: 1 | 2, most = 6): Vec3[][] => {
  const straight = (a: number, b: number): boolean => {
    for (let i = a + 1; i < b; i++) {
      for (let k = 0; k < rings[i].length; k++) {
        const [p, q, r] = [rings[a][k], rings[b][k], rings[i][k]];
        const t = clamp((r[axis] - p[axis]) / (q[axis] - p[axis] || 1));
        if (Math.hypot(...r.map((v, j) => v - lerp(p[j], q[j], t))) > off) {
          return false;
        }
      }
    }
    return true;
  };
  const out = [rings[0]];
  for (let a = 0; a < rings.length - 1;) {
    let b = a + 1;
    // By a joint all of them: the rock turns there.
    while (a > 1 && b < rings.length - 3 && b - a < most && straight(a, b + 1)) {
      b++;
    }
    out.push(rings[b]);
    a = b;
  }
  return out;
};
