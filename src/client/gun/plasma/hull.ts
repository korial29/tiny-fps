// The plasma pistol's lower shell: a crescent from under the nose back under the hand, smooth
// along its curve and tapered to rounded tips (the user, 2026-12-06). Model space as sidearm.ts.
import { mix } from '../loft';
import type { Paint, Station } from '../loft';

/**
 * The hull's stations, forward, up, half width, half height (loft.ts): round the grip's foot and
 * the battery's mouth as wide as the grip needs; ahead of it a slim blade (the user, 2026-12-06:
 * the crescent under the gun finer and more discreet), half as thick.
 */
export const HULL: Station[] = [
  [-0.05, -0.02, 0, 0],
  [-0.045, -0.025, 0.018, 0.012],
  [-0.025, -0.052, 0.032, 0.018],
  [0.01, -0.066, 0.025, 0.0145],
  [0.06, -0.06, 0.019, 0.012],
  [0.11, -0.04, 0.015, 0.0105],
  [0.16, 0, 0.011, 0.0085],
  [0.2, 0.04, 0.0068, 0.006],
  [0.222, 0.065, 0, 0],
];
/** Its satin finish: dark violet, lit by its normal but without the polished metal's highlight. */
export const satin: Paint = (_, n) => {
  const [r, g, b] = mix([0.05, 0.02, 0.11], [0.2, 0.08, 0.36], Math.max(n[1], 0) ** 1.5 * 0.8);
  return [r, g, -1, b];
};
/** Station `t` of the way from `i` to `i + 1` on a Catmull-Rom curve through `st`. */
const between = (st: Station[], i: number, t: number): Station => {
  const [p0, p1, p2, p3] = [i - 1, i, i + 1, i + 2].map(
    k => st[Math.min(Math.max(k, 0), st.length - 1)] as number[],
  );
  const [t2, t3] = [t * t, t * t * t];
  return p1.map(
    (v, k) =>
      0.5 *
      (2 * v +
        (-p0[k] + p2[k]) * t +
        (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * t2 +
        (-p0[k] + 3 * v - 3 * p2[k] + p3[k]) * t3),
  ) as Station;
};

/** The rings that round off a tip from the ring `last` to the point `tip`: the width falling as a quarter ellipse. */
const cap = (last: Station, tip: Station): Station[] =>
  [0.7].map(u => {
    const w = Math.sqrt(1 - u);
    const [f, y] = mix(last as number[], tip as number[], u);
    return [f, y, last[2] * w, last[3] * w];
  });

/**
 * The hull at a level of detail: each span between its rings cut in `k` along a smooth curve, and
 * both tips rounded off. The battery's seat is measured on it near (ammo.ts's PLASMA_WELL).
 */
export const hullOf = (lod: number): Station[] => {
  const k = lod ? 2 : 1;
  const body = HULL.slice(1, -1);
  const out: Station[] = [body[0]];
  for (let i = 0; i < body.length - 1; i++) {
    for (let j = 1; j <= k; j++) {
      out.push(between(body, i, j / k));
    }
  }
  const [rear, nose] = [HULL[0], HULL[HULL.length - 1]];
  return [rear, ...cap(body[0], rear).reverse(), ...out, ...cap(body[body.length - 1], nose), nose];
};
export const HULL_NEAR = hullOf(1);
export const HULL_FAR = hullOf(0);
