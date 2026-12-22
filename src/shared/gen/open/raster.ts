// A plan laid on cells of a metre: its floors, its ramps, its parapets, the buildings' places and
// what is kept clear. The walls are the raster's edges: wherever a floor ends over the void or over a
// floor lower than a step, so no plan can leave one open. No setting's own. No DOM, no Node API.
import { STEP_H } from '../../constants/core';
import { grown } from '../../tactics/buildings/site/place';
import type { Placed } from '../../tactics/buildings/site/place';
import {
  BASE_BACK,
  BASE_FRONT,
  BASE_SIDE,
  FLANK_FRONT,
  FLANK_SIDE,
  RAISE,
  RAMP_L,
  RAMP_SIDE,
} from './data';
import { poolCells } from './pools';
import { SOLID, STACK, SURF } from './types';
import type { Laid, Ramp, Raster, Rect, Shape, Way } from './types';

/** Runs over the cells of `q` within the raster. */
export const each = (r: Raster, q: Rect, f: (i: number, x: number, z: number) => void): void => {
  for (let z = Math.max(0, Math.floor(q[1])); z < Math.min(r.l, Math.ceil(q[3])); z++) {
    for (let x = Math.max(0, Math.floor(q[0])); x < Math.min(r.w, Math.ceil(q[2])); x++) {
      f(x + z * r.w, x, z);
    }
  }
};

/** The half turn about the middle of a w by l map: a footprint's, a ramp's. */
export const turned = (w: number, l: number, [x0, z0, x1, z1]: Rect): Rect => [
  w - x1,
  l - z1,
  w - x0,
  l - z0,
];
const BACK: Record<Way, Way> = { 'x+': 'x-', 'x-': 'x+', 'z+': 'z-', 'z-': 'z+' };

/** How high a ramp stands at (x, z), of the raised level: 0 at its foot, 1 at its top. */
export const climb = ({ q, way }: Ramp, x: number, z: number): number => {
  const [v, a, b] = way[0] === 'x' ? [x, q[0], q[2]] : [z, q[1], q[3]];
  const k = (v - a) / (b - a);
  return way[1] === '+' ? k : 1 - k;
};

/** The way out of a cell on each side: dx, dz. */
export const SIDES = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

/** Whether the floor of cell `i` ends on the side (dx, dz): over the void or a floor lower than a step (a ramp's side: RAMP_SIDE). */
export const ends = (r: Raster, x: number, z: number, dx: number, dz: number): boolean => {
  const h = r.h[x + z * r.w];
  if (Number.isNaN(h)) {
    return false;
  }
  const [u, v] = [x + dx, z + dz];
  if (u < 0 || v < 0 || u >= r.w || v >= r.l) {
    return true;
  }
  const n = r.h[u + v * r.w];
  // A ramp's side is closed from its foot: a squad cut the corner over the low treads and hopped.
  const most = r.sloped[x + z * r.w] && !r.sloped[u + v * r.w] ? RAMP_SIDE : STEP_H;
  return Number.isNaN(n) || h - n > most;
};

/** Building `i` where the plan puts it (place.ts Placed), its floor at `y`. */
export const placedOf = (plan: Laid, i: number, ground: number): Placed => {
  const [x, z] = plan.points[i];
  const h = plan.raster.h[Math.floor(x) + Math.floor(z) * plan.w];
  return { at: [x, ground + h, z], turn: plan.turns[i], form: 0 };
};

/** The plan on its raster, without its clumps but the plan's own (Shape.stacks). */
export const lay = (s: Shape): Laid => {
  const [w, l] = [2 * s.hw, 2 * s.hl];
  const n = w * l;
  const r: Raster = {
    w,
    l,
    h: new Float32Array(n),
    surf: new Uint8Array(n),
    solid: new Uint8Array(n),
    kept: new Uint8Array(n),
    sloped: new Uint8Array(n),
  };
  const own = ([x0, z0, x1, z1]: Rect): Rect => [x0 + s.hw, z0 + s.hl, x1 + s.hw, z1 + s.hl];
  const both = (q: Rect): Rect[] => [own(q), turned(w, l, own(q))];
  const paint = (list: Rect[], f: (i: number) => void) =>
    list.flatMap(both).forEach(q => each(r, q, f));
  paint(s.avenues, i => (r.surf[i] = SURF.AVENUE));
  paint(s.plazas, i => (r.surf[i] = SURF.PLAZA));
  paint(s.bridges, i => (r.surf[i] = SURF.BRIDGE));
  paint(s.voids, i => (r.h[i] = NaN));
  paint(s.decks, i => {
    r.h[i] = RAISE;
    r.surf[i] = SURF.DECK;
  });
  const ramps: Ramp[] = s.ramps.flatMap(({ q, way }) => [
    { q: own(q), way },
    { q: turned(w, l, own(q)), way: BACK[way] },
  ]);
  for (const ramp of ramps) {
    each(r, ramp.q, (i, x, z) => {
      r.h[i] = climb(ramp, x + 0.5, z + 0.5) * RAISE;
      r.surf[i] = SURF.DECK;
      r.sloped[i] = 1;
    });
    // Its mouth and its head stay clear: half its length on from either end.
    const [x0, z0, x1, z1] = ramp.q;
    const m = Math.ceil(RAMP_L / 2);
    const long: Rect = ramp.way[0] === 'x' ? [x0 - m, z0, x1 + m, z1] : [x0, z0 - m, x1, z1 + m];
    each(r, long, i => (r.kept[i] = 1));
  }
  for (let z = 0; z < l; z++) {
    for (let x = 0; x < w; x++) {
      if (SIDES.some(([dx, dz]) => ends(r, x, z, dx, dz))) {
        r.solid[x + z * w] = SOLID.WALL;
      }
    }
  }
  const [bx, bz] = [s.base[0] + s.hw, s.base[1] + s.hl];
  const [ax, az] = [s.a[0] + s.hw, s.a[1] + s.hl];
  const left = ax < w / 2;
  const plan: Laid = {
    kind: s.kind,
    w,
    l,
    bases: [
      [bx, bz],
      [w - bx, l - bz],
    ],
    points: [
      [ax, az],
      [w / 2, l / 2],
      [w - ax, l - az],
    ],
    ramps,
    raster: r,
    clumps: (s.stacks ?? []).flatMap(both).map(q => {
      each(r, q, i => (r.solid[i] = SOLID.TALL));
      return { k: STACK, q, h: 0, tall: true };
    }),
    // A's hut backs onto the map's edge; C's deck runs along it, its steps toward either base.
    turns: left ? [3, 0, 0] : [1, 0, 2],
    raise: s.decks.length ? RAISE : 0,
  };
  for (let i = 0; i < 3; i++) {
    const [lo, hi] = grown(i, placedOf(plan, i, 0));
    each(r, [lo[0], lo[2], hi[0], hi[2]], k => (r.solid[k] = SOLID.SITE));
  }
  const keep = (q: Rect) => each(r, q, i => (r.kept[i] = 1));
  const zone: Rect = [bx - BASE_SIDE, bz - BASE_FRONT, bx + BASE_SIDE, bz + BASE_BACK];
  const flank: Rect = left
    ? [ax - 2, az - FLANK_SIDE, ax + FLANK_FRONT, az + FLANK_SIDE]
    : [ax - FLANK_FRONT, az - FLANK_SIDE, ax + 2, az + FLANK_SIDE];
  for (const q of [zone, flank, ...poolCells([bx, bz])]) {
    keep(q);
    keep(turned(w, l, q));
  }
  return plan;
};
