// The landing's sandbags (docs/ASSAULT.md: arcs on the beach, the bunkers' wings, the trench's
// parapet, the ring round the command post): pillows of burlap laid along a line in running bond,
// each course half a bag along from the last, each bag a little turned, squashed and shaded of its
// own. Drawn over the ghost boxes of shared/beachhead/ (bagBoxes()), a flat colour lit.
import { hash } from '../../shared/maths/hash';
import { BAG } from '../../shared/beachhead/cover';
import { aim, place, solid, type Vec3 } from '../mesh';
import { BURLAP, BURLAP_WANDER } from './data';

/** A bag: a capsule `len` between its ends' middles, of radius `r`, at the near level of detail. */
const BAG_LEN = BAG.bag - 2 * 0.16;
const PILLOW = solid(1, BAG_LEN, [0.15, 0.16, 0.15]);
/** How high a course sits over the last, and the bag's squash (its height over its width). */
const [RISE, SQUASH] = [0.28, 0.86];

/**
 * The bags along the line through `pts` (x, z), `courses` high on the ground `gy`, seeded by `s`:
 * each course as many bags as fit, every other one shifted half a bag and one fewer.
 */
export const bags = (
  o: number[],
  pts: [number, number][],
  courses: number,
  gy: (x: number, z: number) => number,
  s: number,
) => {
  // The line's length at each point, to place the bags by distance along it.
  const at = [0];
  for (let i = 1; i < pts.length; i++) {
    at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = at[at.length - 1];
  /** The point and the tangent at distance d along the line. */
  const point = (d: number): [number, number, number, number] => {
    let i = 1;
    while (i < pts.length - 1 && at[i] < d) {
      i++;
    }
    const t = (d - at[i - 1]) / (at[i] - at[i - 1] || 1);
    const [a, b] = [pts[i - 1], pts[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      (b[0] - a[0]) / l,
      (b[1] - a[1]) / l,
    ];
  };
  const n = Math.max(1, Math.round(total / BAG.bag));
  const step = total / n;
  for (let c = 0; c < courses; c++) {
    const odd = c % 2;
    for (let k = 0; k < n - odd; k++) {
      const h = (j: number) => hash(s * 64 + c * 16 + k, j, 91);
      const [x, z, tx, tz] = point(step * (k + 0.5 + odd / 2));
      // Each bag turned a little, a little off the line, its own shade.
      const turn = 0.25 * (h(1) - 0.5);
      const [fx, fz] = [tx - turn * tz, tz + turn * tx];
      const l = Math.hypot(fx, fz);
      const f: Vec3 = [fx / l, 0, fz / l];
      const off = 0.04 * (h(2) - 0.5);
      const [cx, cz] = [x - tz * off, z + tx * off];
      const y = gy(cx, cz) + 0.1 + c * RISE;
      const k2 = 1 + BURLAP_WANDER * (h(3) - 0.5) - (c ? 0 : 0.12);
      const tint = BURLAP.map(v => v * k2);
      const w = (1.05 + 0.15 * h(4)) * (step / BAG.bag);
      place(
        o,
        PILLOW,
        [cx - (f[0] * BAG_LEN * w) / 2, y, cz - (f[2] * BAG_LEN * w) / 2],
        aim(f, [-f[2], 0, f[0]]),
        [0, 0, 0],
        [1.12, SQUASH * (0.92 + 0.16 * h(5)), w],
        tint,
      );
    }
  }
};
