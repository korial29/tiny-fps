import type { Rover } from '../types';
import { axes, point } from './axes';
import { WING_BOXES, SHIP, abs, max, min, sqrt } from './constants';
import type { Vec3 } from './constants';

/**
 * Where a shot from `o` along the unit `d` meets the hull within `m` metres: the distance, or
 * Infinity. The hull is the HITS spheres.
 */
export const struck = (r: Rover, o: Vec3, d: Vec3, m: number): number => {
  let best = wingStruck(r, o, d);
  for (const k of SHIP.HITS) {
    const c = point(r, 0, 0, k);
    const [px, py, pz] = [o[0] - c[0], o[1] - c[1], o[2] - c[2]];
    const b = px * d[0] + py * d[1] + pz * d[2];
    const q = px * px + py * py + pz * pz - SHIP.HIT * SHIP.HIT;
    const disc = b * b - q;
    if (disc < 0) {
      continue;
    }
    const t = max(0, -b - sqrt(disc));
    if (t <= m && t < best) {
      best = t;
    }
  }
  return best <= m ? best : Infinity;
};

/** `v` in the ship's frame: right, up and ahead of its centre (`at`), or along its axes. */
const frame = (r: Rover, v: Vec3, at = true): Vec3 => {
  const q = at ? [v[0] - r.x, v[1] - r.y, v[2] - r.z] : v;
  return axes(r).map(e => e[0] * q[0] + e[1] * q[1] + e[2] * q[2]) as Vec3;
};
/** The boxes of both wings, each [right, up, ahead] from, to. */
const BOXES = [-1, 1].flatMap(s =>
  WING_BOXES.map(([x, y, a]) => [s > 0 ? x : [-x[1], -x[0]], y, a]),
);

/** Where a shot from `o` along the unit `d` first enters a wing: the distance, or Infinity. */
const wingStruck = (r: Rover, o: Vec3, d: Vec3): number => {
  const [lo, ld] = [frame(r, o), frame(r, d, false)];
  let best = Infinity;
  for (const box of BOXES) {
    let [t0, t1] = [0, Infinity];
    for (let n = 0; n < 3 && t0 <= t1; n++) {
      const [from, to] = box[n];
      if (abs(ld[n]) < 1e-9) {
        if (lo[n] < from || lo[n] > to) {
          t0 = Infinity;
        }
        continue;
      }
      const [a, b] = [(from - lo[n]) / ld[n], (to - lo[n]) / ld[n]];
      t0 = max(t0, min(a, b));
      t1 = min(t1, max(a, b));
    }
    if (t0 <= t1 && t0 < best) {
      best = t0;
    }
  }
  return best;
};

/** The distance from `c` to the nearest point of the hull's spheres and the wings, 0 inside. */
export const reach = (r: Rover, c: Vec3): number => {
  const l = frame(r, c);
  return min(
    ...SHIP.HITS.map(k => {
      const [x, y, z] = point(r, 0, 0, k).map((v, n) => c[n] - v);
      return max(0, sqrt(x * x + y * y + z * z) - SHIP.HIT);
    }),
    ...BOXES.map(box =>
      sqrt(box.reduce((s, [from, to], n) => s + max(0, from - l[n], l[n] - to) ** 2, 0)),
    ),
  );
};
