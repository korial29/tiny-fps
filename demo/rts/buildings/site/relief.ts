// Where a building stands on a map whose floor is a relief (the moon's crater, lot 4, 2026-12-20,
// the main session: the Offensive on Tranquility). The relief is never dug nor raised: each
// building stands on a slab of its own over it (data.ts SLAB_*), A and C a concrete plinth over
// the regolith, B a deck across the rille on the centre line, a crossing of its own. The slab's top
// is the highest ground under it, so nothing of the relief comes up through it, and its edge
// steps down SLAB_STEP at most, under a body's step (STEP_H). Pure, no DOM (site.moon.test.ts).
import { ground } from '../../../../src/shared/relief';
import { near } from '../../../../src/shared/world';
import type { Box } from '../data';
import {
  DECK_BEAR,
  DECK_DEPTH,
  DECK_HOLD,
  ROVER_ROOM,
  SITE_ITEM,
  SITE_LANE,
  SLAB_GAP,
  SLAB_LIFT,
  SLAB_SINK,
  SLAB_STEP,
} from './data';
import { offRect, segOff } from './ground';
import type { Ground } from './ground';
import { formOf, grown } from './place';

type Vec3 = [number, number, number];

/** A building's slab where it stands: its box, its top (the building's floor). */
export interface Slab {
  box: Box;
  top: number;
}

/**
 * The slab building `i` stands on with its pivot at (x, z), turned `turn`, in form `form`, or why it
 * cannot stand there: its floor's plan (Form.floor round the envelope); B's, when its middle is
 * over the rille, out over each lip DECK_BEAR metres. Ground under all of it but the rille; its top
 * the highest ground, its edge SLAB_STEP over the lowest at most; no brush within SLAB_GAP, no leg's
 * line within SITE_LANE, no pick-up, spawn or base within SITE_ITEM,
 * no parked rover within ROVER_ROOM more.
 */
export const slabOf = (
  g: Ground,
  i: number,
  x: number,
  z: number,
  turn: number,
  form: number,
): Slab | string => {
  const w = g.w;
  const r = w.relief!;
  const p = { at: [x, 0, z] as Vec3, turn, form };
  const f = formOf(i, p);
  const [lo, hi] = grown(i, p, f.floor);
  let [z0, z1] = [lo[2], hi[2]];
  const mid = (z0 + z1) / 2;
  const deck = i === 1 && mid > r.hole[1] && mid < r.hole[3];
  if (deck) {
    [z0, z1] = [Math.min(z0, r.hole[1] - DECK_BEAR), Math.max(z1, r.hole[3] + DECK_BEAR)];
  }
  const [x0, x1] = [lo[0], hi[0]];
  // Within the arena's width, which the rille spans (moon.ts: x 0 to 160).
  if (x0 < r.hole[0] || x1 > r.hole[2]) {
    return 'edge';
  }
  let [top, low] = [-Infinity, Infinity];
  // A deck's samples over each lip and those with ground under them: it spans a notch (a pit)
  // as it spans the rille, but rests on ground over DECK_HOLD of each lip at least.
  const lips = [0, 0, 0, 0];
  /** Weighs the ground at (u, v): false where there is none and no deck spans it. */
  const take = (u: number, v: number) => {
    const h = ground(w, u, v);
    const side = v <= r.hole[1] ? 0 : v >= r.hole[3] ? 2 : -1;
    if (deck && side >= 0) {
      lips[side]++;
    }
    if (!Number.isFinite(h)) {
      return deck;
    }
    if (deck && side >= 0) {
      lips[side + 1]++;
    }
    top = Math.max(top, h);
    low = Math.min(low, h);
    return true;
  };
  // The corners, the edges' middles and the middle first: most spots fail there, at a ninth of
  // the cost; then every half metre.
  for (const n of [2, Math.ceil(Math.max(x1 - x0, z1 - z0) / 0.5)]) {
    const nx = Math.min(n, Math.ceil((x1 - x0) / 0.5));
    const nz = Math.min(n, Math.ceil((z1 - z0) / 0.5));
    for (let a = 0; a <= nx; a++) {
      for (let b = 0; b <= nz; b++) {
        if (!take(x0 + ((x1 - x0) * a) / nx, z0 + ((z1 - z0) * b) / nz)) {
          return 'floor';
        }
      }
    }
    if (
      top - low > SLAB_STEP ||
      (deck && !(lips[1] >= DECK_HOLD * lips[0] && lips[3] >= DECK_HOLD * lips[2]))
    ) {
      return 'floor';
    }
  }
  // SLAB_LIFT over it, to the centimetre: one top on every machine, the float32 lattice's.
  top = Math.ceil((top + SLAB_LIFT) * 100 - 1e-6) / 100;
  if (top - low > SLAB_STEP) {
    return 'floor';
  }
  const box: Box = [
    [x0, Math.min(low - SLAB_SINK, top - (deck ? DECK_DEPTH : SLAB_SINK)), z0],
    [x1, top, z1],
  ];
  const height = top + f.env[1][1] - f.env[0][1];
  const yNear = (y: number) => y > low - 1 && y < height + 1;
  if (g.lanes.some(([a, c]) => (yNear(a[1]) || yNear(c[1])) && segOff(box, a, c) < SITE_LANE)) {
    return 'leg';
  }
  if (g.fixed.some(q => yNear(q[1]) && offRect(box, q[0], q[2]) < SITE_ITEM)) {
    return 'item';
  }
  if (g.rovers.some(q => offRect(box, q[0], q[2]) < SITE_ITEM + ROVER_ROOM)) {
    return 'item';
  }
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const reach = Math.hypot(x1 - x0, z1 - z0) / 2 + SLAB_GAP;
  const into = near(w, cx, cz, reach).some(k => {
    const o = w.def.brushes[k];
    return (
      o.max[1] > low + 0.02 &&
      o.min[1] < height &&
      o.min[0] < x1 + SLAB_GAP &&
      o.max[0] > x0 - SLAB_GAP &&
      o.min[2] < z1 + SLAB_GAP &&
      o.max[2] > z0 - SLAB_GAP
    );
  });
  return into ? 'brush' : { box, top };
};
