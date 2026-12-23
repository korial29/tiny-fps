// Where a building stands on a map whose floor is a relief (the moon's crater, lot 4, 2026-12-20,
// the main session: the Offensive on Tranquility). The relief is never dug nor raised: each
// building stands on a slab of its own over it (data.ts SLAB_*), A and C a concrete plinth over
// the regolith, B a deck across the rille on the centre line, a crossing of its own. The slab's top
// is the highest ground under it, so nothing of the relief comes up through it, and its edge
// steps down SLAB_STEP at most, under a body's step (STEP_H). On a map with a sea (Landfall's
// generated variants, lot 5, 2026-12-20) there is no rille: each of the three a concrete plinth on
// dry sand (dryAround()), its relief's hole the bunker's, which no slab goes over. Pure, no DOM
// (site.moon.test.ts, site.beach.test.ts).
import { ground } from '../../../relief';
import { near } from '../../../world';
import type { Box } from '../data';
import {
  DECK_BEAR,
  DECK_DEPTH,
  DECK_HOLD,
  DRY,
  ROVER_ROOM,
  SHORE,
  SITE_ITEM,
  SITE_LANE,
  SLAB_GAP,
  SLAB_LIFT,
  SLAB_SINK,
  SLAB_STEP,
  INSET,
  STEPS,
  TREAD,
} from './data';
import { offRect, segOff } from './ground';
import type { Ground } from './ground';
import { formOf, grown } from './place';

type Vec3 = [number, number, number];

/**
 * Whether the ground under the box (x0, z0, x1, z1) and SHORE metres round it, every metre, stands
 * DRY over the sea's surface `sea`: no slab in the water nor at its edge. The relief's hole (the
 * bunker's, no ground) fails too: nothing stands within SHORE of the bunker's pit.
 */
export const dryAround = (
  w: Ground['w'],
  sea: number,
  [x0, z0, x1, z1]: [number, number, number, number],
): boolean => {
  const [u0, u1, v0, v1] = [x0 - SHORE, x1 + SHORE, z0 - SHORE, z1 + SHORE];
  const [nu, nv] = [Math.ceil(u1 - u0), Math.ceil(v1 - v0)];
  for (let a = 0; a <= nu; a++) {
    for (let b = 0; b <= nv; b++) {
      const h = ground(w, u0 + ((u1 - u0) * a) / nu, v0 + ((v1 - v0) * b) / nv);
      if (h < sea + DRY) {
        return false;
      }
    }
  }
  return true;
};

/**
 * The lowest ground along side `side` (-x, +x, -z, +z) of the rectangle (x0, z0, x1, z1), in the
 * strip out to `k` TREAD past it (k 0: its edge) and round its corners as far, every half metre;
 * -Infinity where one has none.
 */
const stripLow = (
  w: Ground['w'],
  [x0, z0, x1, z1]: [number, number, number, number],
  side: number,
  k: number,
): number => {
  const d = k * TREAD;
  const [u0, u1, v0, v1] =
    side === 0
      ? [x0 - d, x0, z0 - d, z1 + d]
      : side === 1
        ? [x1, x1 + d, z0 - d, z1 + d]
        : side === 2
          ? [x0 - d, x1 + d, z0 - d, z0]
          : [x0 - d, x1 + d, z1, z1 + d];
  const [nu, nv] = [
    Math.max(1, Math.ceil((u1 - u0) / 0.5)),
    Math.max(1, Math.ceil((v1 - v0) / 0.5)),
  ];
  let low = Infinity;
  for (let a = 0; a <= nu; a++) {
    for (let b = 0; b <= nv; b++) {
      low = Math.min(low, ground(w, u0 + ((u1 - u0) * a) / nu, v0 + ((v1 - v0) * b) / nv));
    }
  }
  return low;
};

/** A building's slab where it stands: its box, its top (the building's floor). */
export interface Slab {
  box: Box;
  top: number;
  /** On a sea's map, the steps round it down to the sand, the first the highest (none on the moon). */
  steps?: Box[];
  /** On a sea's map, the debris it takes the place of, with their twins (brush indices). */
  cleared?: number[];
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
  // A sea's map has no rille: its relief's hole is the bunker's.
  const sea = w.def.water;
  const deck = sea === undefined && i === 1 && mid > r.hole[1] && mid < r.hole[3];
  if (deck) {
    [z0, z1] = [Math.min(z0, r.hole[1] - DECK_BEAR), Math.max(z1, r.hole[3] + DECK_BEAR)];
  }
  const [x0, x1] = [lo[0], hi[0]];
  // Within the arena's width, which the rille spans (moon.ts: x 0 to 160).
  if (sea === undefined && (x0 < r.hole[0] || x1 > r.hole[2])) {
    return 'edge';
  }
  // On a sea's map, the sand's slope from the waterline to the trees: up to STEPS steps round the
  // slab (steps below), each SLAB_STEP down.
  const rise = sea === undefined ? SLAB_STEP : SLAB_STEP * (STEPS + 1);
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
      top - low > rise ||
      (deck && !(lips[1] >= DECK_HOLD * lips[0] && lips[3] >= DECK_HOLD * lips[2]))
    ) {
      return 'floor';
    }
    // What stands in the bare slab's way over these nine points stands in the way of the whole:
    // the rest only lowers `low`, raises `top` and widens the box by its steps. So most spots are
    // refused here, before the ground is read every half metre (the CI's slowest test, 2026-12-23).
    if (n === 2) {
      const bare: Box = [
        [x0, low, z0],
        [x1, top, z1],
      ];
      const got = clearOf(g, f, bare, bare, low, top, x0, z0, x1, z1, 0);
      if (typeof got === 'string') {
        return got;
      }
    }
  }
  // SLAB_LIFT over it, to the centimetre: one top on every machine, the float32 lattice's.
  top = Math.ceil((top + SLAB_LIFT) * 100 - 1e-6) / 100;
  if (top - low > rise) {
    return 'floor';
  }
  const box: Box = [
    [x0, Math.min(low - SLAB_SINK, top - (deck ? DECK_DEPTH : SLAB_SINK)), z0],
    [x1, top, z1],
  ];
  if (sea === undefined) {
    return clearOf(g, f, box, box, low, top, x0, z0, x1, z1);
  }
  // The steps down from the slab's edge to the sand (Landfall, lot 5): on each side whose sand
  // lies lower, as many as bring the last one's edge within SLAB_STEP of the lowest sand by it,
  // STEPS at most, each TREAD out and SLAB_STEP lower. Step k is a box under the slab, out by k
  // TREAD on the sides with k steps or more, INSET in on the others (no face against the slab's).
  const rect: [number, number, number, number] = [x0, z0, x1, z1];
  /** The lowest sand by the last step of each side. */
  const lows = [low, low, low, low];
  const sides = [0, 1, 2, 3].map(side => {
    let [k, out] = [0, Infinity];
    while (k < STEPS + 1) {
      lows[side] = stripLow(w, rect, side, k);
      out = Math.min(out, lows[side]);
      if (!(top - k * SLAB_STEP - out > SLAB_STEP)) {
        return k;
      }
      k++;
    }
    return Number.isFinite(out) ? k : STEPS + 1;
  });
  if (sides.some(k => k > STEPS)) {
    return 'floor';
  }
  const n = Math.max(...sides);
  const reach = sides.map(k => k * TREAD);
  const [o0, p0, o1, p1] = [x0 - reach[0], z0 - reach[2], x1 + reach[1], z1 + reach[3]];
  const out = Math.min(low, ...lows);
  const bottom = Math.min(box[0][1], out - SLAB_SINK);
  box[0][1] = bottom;
  const steps: Box[] = [];
  for (let k = 1; k <= n; k++) {
    const by = (side: number) => (sides[side] >= k ? k * TREAD : -INSET);
    steps.push([
      [x0 - by(0), bottom, z0 - by(2)],
      [x1 + by(1), top - k * SLAB_STEP, z1 + by(3)],
    ]);
  }
  if (!dryAround(w, sea, [o0, p0, o1, p1])) {
    return 'wet';
  }
  const outer: Box = [
    [o0, bottom, p0],
    [o1, top, p1],
  ];
  // A leg may run over a step (under STEP_H), not into the slab.
  const got = clearOf(g, f, box, outer, out, top, o0, p0, o1, p1);
  return typeof got === 'string' ? got : { ...got, box, steps };
};

/**
 * Why the slab `slab` may not stand, `box` its outer edge (its steps' on a sea's map, else the
 * slab), over ground as low as `low`, its top `top`, for a building of form `f`: a leg by the
 * slab, a pick-up, a rover or a brush within `gap` of its edge; else the slab.
 */
const clearOf = (
  g: Ground,
  f: ReturnType<typeof formOf>,
  slab: Box,
  box: Box,
  low: number,
  top: number,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  gap = SLAB_GAP,
): Slab | string => {
  const w = g.w;
  const height = top + f.env[1][1] - f.env[0][1];
  const yNear = (y: number) => y > low - 1 && y < height + 1;
  if (g.lanes.some(([a, c]) => (yNear(a[1]) || yNear(c[1])) && segOff(slab, a, c) < SITE_LANE)) {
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
  const reach = Math.hypot(x1 - x0, z1 - z0) / 2 + gap;
  const by = near(w, cx, cz, reach).filter(k => {
    const o = w.def.brushes[k];
    return (
      o.max[1] > low + 0.02 &&
      o.min[1] < height &&
      o.min[0] < x1 + gap &&
      o.max[0] > x0 - gap &&
      o.min[2] < z1 + gap &&
      o.max[2] > z0 - gap
    );
  });
  // On a sea's map, the field's debris goes with its twin (ground.ts debrisOf()); none on the moon.
  if (by.some(k => !g.props.has(k))) {
    return 'brush';
  }
  const cleared = by.flatMap(k => g.props.get(k)!);
  return cleared.length ? { box: slab, top, cleared } : { box: slab, top };
};
