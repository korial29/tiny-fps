// The plasma pistol's lower shell: a crescent from under the nose back under the hand, smooth
// along its curve and tapered to rounded tips (the user, 2026-12-06). Model space as sidearm.ts.
import { blend } from '../../shape/vec';
import { ring } from '../loft';
import type { Paint, Station } from '../loft';
import { prism } from './prism';
import { HULL, HULL_FACET } from './data';

// The names importers take from here.
export { HULL } from './data';

/** Its satin finish: dark violet, lit by its normal but without the polished metal's highlight. */
export const satin: Paint = (_, n) => {
  const [r, g, b] = blend([0.05, 0.02, 0.11], [0.2, 0.08, 0.36], Math.max(n[1], 0) ** 1.5 * 0.8);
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
    const [f, y] = blend(last as number[], tip as number[], u);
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

/**
 * Appends the hull through `st` faceted as the body (the user, 2026-12-15): `n` flat faces round,
 * its corners half a face off the sides' middles (so its flanks, top and foot are flats), its tips
 * cut off flat where its rings end.
 */
export const facets = (out: number[], st: Station[], n: number) => {
  const live = st.map((r, i) => [r, i] as const).filter(([r]) => r[2] > 0);
  prism(
    out,
    live.map(([, i]) => Array.from({ length: n }, (_, k) => ring(st, i, k + HULL_FACET, n))),
    j => {
      const [f, y, , , x = 0] = live[j][0];
      return [x, y, -f];
    },
    satin,
  );
};
