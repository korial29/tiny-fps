// The xenomorph's shoulder spurs: a short fin rising out of the top-back of each shoulder's muscle
// mass (the arm's deltoid, ARM_X in skin/xeno.ts; a separate hood shell over it until pass 20,
// 2026-12-08). Numbers in data/peak.ts.

import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { facets } from '../shape/sweep';
import { on } from './common';
import { CHITIN_X } from './data/common';
import { PEAK_LONG, PEAK_ROOT, PEAK_TIP, PEAK_WIDE } from './data/peak';

/**
 * The shoulders' spurs on the chest joint at `at` turned `q` (PEAK_ROOT): flat blades of four facets
 * from their roots sunk in the shoulders' muscle to their tips, up and back whatever the arms do.
 */
export const peaks = (out: Out, at: Vec3, q: Quat): void => {
  for (const s of [-1, 1]) {
    const root: Vec3 = [s * PEAK_ROOT[0], PEAK_ROOT[1], PEAK_ROOT[2]];
    const tip: Vec3 = [s * PEAK_TIP[0], PEAK_TIP[1], PEAK_TIP[2]];
    // Its length across its way in the body's middle plane: a broad fin seen from the side.
    const [dy, dz] = [tip[1] - root[1], tip[2] - root[2]];
    const e = Math.hypot(dy, dz);
    const [ay, az] = [-dz / e, dy / e];
    const diamond = (k: number): Vec3[] => {
      const p = [0, 1, 2].map(d => root[d] + (tip[d] - root[d]) * k);
      const [l, h] = [PEAK_LONG * (1 - k), PEAK_WIDE * (1 - k)];
      return [
        [p[0], p[1] + ay * l, p[2] + az * l],
        [p[0] + h, p[1], p[2]],
        [p[0], p[1] - ay * l, p[2] - az * l],
        [p[0] - h, p[1], p[2]],
      ];
    };
    facets(
      out,
      [diamond(0), diamond(0.5), [tip]].map(r => r.map(p => on(at, q, p))),
      () => CHITIN_X,
    );
  }
};
