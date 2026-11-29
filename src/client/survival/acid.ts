// The pool of acid under a fallen xenomorph in survival (POOL_R in shared/survival/acid.ts, where it
// burns): a flat blob on the floor where it fell, spreading out over POOL_GROW seconds, glowing
// a sickly yellow green at its middle, darker at its ragged rim. No DOM, no GL.
import { POOL_R } from '../../shared/survival/acid';
import type { PlayerState } from '../../shared/types';
import type { Out } from '../verts';

/** The burst of acid out of a xenomorph as it falls: from that height (metres), its drops and their speed (m/s). */
export const [SPLASH_AT, SPLASH_DROPS, SPLASH_SPEED] = [0.9, 36, 4];
/** Seconds a pool takes to spread to its full size. */
export const POOL_GROW = 1.2;
/** Its rim's points, and how far over the floor it lies (metres). */
const [RIM, LIFT] = [32, 0.015];
/** Its middle, bright enough to bloom, and its rim (unlit colours, layer -2). */
export const [CORE, EDGE] = [
  [0.55, 0.95, 0.08],
  [0.16, 0.3, 0.02],
];

/** The rim's reach at angle `a` for the pool of player `id`, a share of POOL_R: ragged, the same every frame. */
const reach = (id: number, a: number) =>
  0.84 + 0.1 * Math.sin(2 * a + id * 1.7) + 0.06 * Math.sin(5 * a + id * 2.9);

/** Appends the pool of the fallen `p`, `age` seconds after it fell. */
export const pool = (out: Out, p: PlayerState, age: number) => {
  const t = Math.min(age / POOL_GROW, 1);
  // Fast at first, then slowing: a spill.
  const r = POOL_R * (1 - (1 - t) ** 3);
  if (r < 0.01) {
    return;
  }
  const y = p.y + LIFT;
  const at = (i: number) => {
    const a = (i * 2 * Math.PI) / RIM;
    const k = r * reach(p.id, a);
    return [p.x + Math.cos(a) * k, y, p.z + Math.sin(a) * k];
  };
  const put = (v: number[], [cr, cg, cb]: number[]) =>
    out.push(v[0], v[1], v[2], 0, 1, 0, cr, cg, -2, cb);
  for (let i = 0; i < RIM; i++) {
    // Wound so that its face is up.
    put([p.x, y, p.z], CORE);
    put(at(i + 1), EDGE);
    put(at(i), EDGE);
  }
};
