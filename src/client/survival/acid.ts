// The pool of acid under a fallen xenomorph in survival (POOL_R in shared/survival/acid.ts, where it
// burns): a flat blob on the floor where it fell, spreading out over POOL_GROW seconds, glowing
// a sickly yellow green at its middle, darker at its ragged rim. No DOM, no GL.
import { POOL_R } from '../../shared/survival/acid';
import type { PlayerState } from '../../shared/types';
import type { Vec3 } from '../mesh';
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

/**
 * Appends a flat blob on the floor at `at`, `r` metres wide at the share `reach(angle)` of it, of `rim`
 * points: `core` at its middle, `edge` at its rim, in the layer `layer` (mesh.ts STRIDE).
 */
export const blob = (
  out: Out,
  [x, floor, z]: Vec3,
  r: number,
  rim: number,
  reach: (a: number) => number,
  core: number[],
  edge: number[],
  layer: number,
) => {
  const y = floor + LIFT;
  const put = (px: number, pz: number, [cr, cg, cb]: number[]) =>
    out.push(px, y, pz, 0, 1, 0, cr, cg, layer, cb);
  const on = (i: number) => {
    const a = (i * 2 * Math.PI) / rim;
    const k = r * reach(a);
    put(x + Math.cos(a) * k, z + Math.sin(a) * k, edge);
  };
  for (let i = 0; i < rim; i++) {
    // Wound so that its face is up.
    put(x, z, core);
    on(i + 1);
    on(i);
  }
};

/** Appends the pool of the fallen `p`, `age` seconds after it fell. */
export const pool = (out: Out, p: PlayerState, age: number) => {
  const t = Math.min(age / POOL_GROW, 1);
  // Fast at first, then slowing: a spill.
  const r = POOL_R * (1 - (1 - t) ** 3);
  if (r < 0.01) {
    return;
  }
  blob(out, [p.x, p.y, p.z], r, RIM, a => reach(p.id, a), CORE, EDGE, -2);
};
