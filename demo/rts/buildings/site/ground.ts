// What a building placed on a generated Highline (search.ts) must keep to: the variant's floors,
// its brushes, its route legs and its pick-ups, and the props it may take the place of. Pure, no
// DOM.
import { end } from '../../../../src/shared/nav/crossings';
import { ground } from '../../../../src/shared/relief';
import type { Leg } from '../../../../src/shared/routes/legs';
import { atPoint, bodyTop, build, near } from '../../../../src/shared/world';
import type { Brush, World, WorldDef } from '../../../../src/shared/world';
import type { Box } from '../data';
import { CAMP_R, DEBRIS, PROP_H, PROP_SIDE, SITE_ITEM, SITE_LANE } from './data';
import { moonJumps } from './moon';
import { formOf, grown } from './place';
import type { Placed } from './place';

type Vec3 = [number, number, number];

/** The racks of a team (TeamDef) that may move out of a building's way, each with its twin. */
export const RACKS = ['rack', 'blade', 'rail', 'rifle', 'flak', 'rocket'] as const;

/**
 * The highest top over (x, z) that is not above `y` (the floor a body there stands on), the
 * relief's ground too (none on Highline), or -Infinity.
 */
const floorUnder = (w: World, x: number, z: number, y = Infinity): number => {
  const g = ground(w, x, z);
  let top = g <= y + 1e-3 ? g : -Infinity;
  for (const k of atPoint(w, x, z)) {
    const b = w.def.brushes[k];
    if (b.min[0] <= x && x <= b.max[0] && b.min[2] <= z && z <= b.max[2]) {
      const t = bodyTop(b);
      if (t <= y + 1e-3 && t > top) {
        top = t;
      }
    }
  }
  return top;
};

/** The floor seen from above at (x, z): the highest top. */
export const floorAt = (w: World, x: number, z: number): number => floorUnder(w, x, z);

/** Whether the floor under x0..x1, z0..z1 is all at `h`, sampled every half metre. */
export const level = (w: World, [lo, hi]: Box, h: number): boolean => {
  const nx = Math.ceil((hi[0] - lo[0]) / 0.5);
  const nz = Math.ceil((hi[2] - lo[2]) / 0.5);
  for (let a = 0; a <= nx; a++) {
    for (let b = 0; b <= nz; b++) {
      const x = lo[0] + ((hi[0] - lo[0]) * a) / nx;
      const z = lo[2] + ((hi[2] - lo[2]) * b) / nz;
      if (Math.abs(floorUnder(w, x, z, h + 0.05) - h) > 0.05) {
        return false;
      }
    }
  }
  return true;
};

/** The brushes rising over `h` within the plan of `[lo, hi]`, under hi's height, by index. */
export const inside = (w: World, [lo, hi]: Box, h: number): number[] =>
  near(
    w,
    (lo[0] + hi[0]) / 2,
    (lo[2] + hi[2]) / 2,
    Math.max(hi[0] - lo[0], hi[2] - lo[2]) / 2,
  ).flatMap(k => {
    const b = w.def.brushes[k];
    return b.min[0] < hi[0] &&
      b.max[0] > lo[0] &&
      b.min[2] < hi[2] &&
      b.max[2] > lo[2] &&
      b.min[1] < hi[1] &&
      bodyTop(b) > h + 0.05
      ? [k]
      : [];
  });

/** Metres in plan from (x, z) to the rectangle of `r`. */
export const offRect = ([lo, hi]: Box, x: number, z: number): number =>
  Math.hypot(Math.max(lo[0] - x, 0, x - hi[0]), Math.max(lo[2] - z, 0, z - hi[2]));

/** Metres in plan from the segment a..b to the rectangle of `r`, sampled every half metre. */
export const segOff = (r: Box, a: Vec3, b: Vec3): number => {
  // Far off the rectangle round both ends: the nearest end is near enough an answer.
  const box: Box = [
    [Math.min(a[0], b[0]), 0, Math.min(a[2], b[2])],
    [Math.max(a[0], b[0]), 0, Math.max(a[2], b[2])],
  ];
  const gap = Math.max(
    box[0][0] - r[1][0],
    r[0][0] - box[1][0],
    box[0][2] - r[1][2],
    r[0][2] - box[1][2],
  );
  if (gap > SITE_LANE + SITE_ITEM) {
    return gap;
  }
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.5));
  let d = Infinity;
  for (let k = 0; k <= n; k++) {
    d = Math.min(d, offRect(r, a[0] + ((b[0] - a[0]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n));
  }
  return d;
};

/**
 * The legs' lines a map's bots fly (routes and jumps), each from its start: [from, to] pairs. A
 * run on one floor is left out, the nav's mesh walks it round a building (gen/highline/
 * routes.test.ts: no link); the run-up of a sprinted leap (its link's, nav/build.ts links()), its
 * corners and a run up or down a stair are kept.
 */
const lanesOf = (def: WorldDef, w: World): [Vec3, Vec3][] => {
  const out: [Vec3, Vec3][] = [];
  for (const { from, legs } of [
    ...(def.routes ?? []).flat(),
    ...(def.jumps ?? []),
    ...moonJumps(def),
  ]) {
    let at = from;
    for (const [k, l] of (legs as Leg[]).entries()) {
      const to = end(l);
      const next = legs[k + 1];
      const runUp = (next?.k === 'leap' && next.sprint) || (l.k === 'go' && l.bend);
      const flat =
        l.k === 'go' &&
        !runUp &&
        Math.abs(at[1] - to[1]) < 0.05 &&
        Math.abs(floorAt(w, (at[0] + to[0]) / 2, (at[2] + to[2]) / 2) - to[1]) < 0.05;
      if ('at' in l) {
        const mid: Vec3 = [l.at[0], at[1], l.at[1]];
        out.push([at, mid], [mid, to]);
      } else if (!flat) {
        out.push([at, to]);
      }
      at = to;
    }
  }
  return out;
};

/** What a placement keeps to: the map's world, its legs, its pick-ups and racks, its props. */
export interface Ground {
  w: World;
  lanes: [Vec3, Vec3][];
  /** The pick-ups (packs, ammo, cells, vests) and the racks, which may move (search.ts movesOf()). */
  picks: Vec3[];
  /** The bases, the spawns and the plates, which stay. */
  fixed: Vec3[];
  /** The brushes a building may take the place of (propsOf()), each with its group. */
  props: Map<number, number[]>;
  /**
   * On a map with relief (relief.ts): its parked rovers. Its pick-ups and racks stand where they
   * are (`fixed`, `picks` empty), and no prop goes.
   */
  rovers: Vec3[];
}

const touch = (a: Brush, b: Brush) =>
  [0, 1, 2].every(k => a.min[k] <= b.max[k] + 0.05 && b.min[k] <= a.max[k] + 0.05);

/**
 * The brushes a building may take the place of, by index, each with its group: the props of
 * gen/highline/place.ts and tiers.ts (a crate, a hut, a screen, a terrace's slab with its deck), a
 * group of small brushes touching each other alone on a roof, PROP_H high and PROP_SIDE across
 * at most, off every leg, touching nothing else above the roof. Not a stair (it touches the roof
 * it climbs to), a parapet, a bridge (over a gap) nor a building.
 */
const propsOf = (w: World, lanes: [Vec3, Vec3][]): Map<number, number[]> => {
  const all = w.def.brushes;
  const small = (b: Brush) =>
    !b.ghost &&
    b.max[1] - b.min[1] <= PROP_H &&
    Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]) <= PROP_SIDE;
  const up = all.map((_, k) => k);
  const root = (k: number): number => (up[k] === k ? k : (up[k] = root(up[k])));
  const ks = all.flatMap((b, k) => (small(b) ? [k] : []));
  for (const k of ks) {
    const b = all[k];
    for (const j of atPoint(w, (b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2)) {
      if (j !== k && small(all[j]) && touch(b, all[j])) {
        up[root(j)] = root(k);
      }
    }
  }
  const groups = new Map<number, number[]>();
  for (const k of ks) {
    groups.set(root(k), [...(groups.get(root(k)) ?? []), k]);
  }
  const out = new Map<number, number[]>();
  for (const g of groups.values()) {
    const lo = [0, 1, 2].map(i => Math.min(...g.map(k => all[k].min[i]))) as Vec3;
    const hi = [0, 1, 2].map(i => Math.max(...g.map(k => all[k].max[i]))) as Vec3;
    const h = lo[1];
    const near = (y: number) => y > h - 1 && y < hi[1] + 1;
    const ring: Box = [
      [lo[0] - 0.5, h, lo[2] - 0.5],
      [hi[0] + 0.5, h, hi[2] + 0.5],
    ];
    if (
      hi[1] - h <= PROP_H &&
      Math.max(hi[0] - lo[0], hi[2] - lo[2]) <= PROP_SIDE &&
      level(w, ring, h) &&
      !lanes.some(([a, c]) => (near(a[1]) || near(c[1])) && segOff([lo, hi], a, c) < SITE_LANE) &&
      !g.some(k => all.some((o, j) => !g.includes(j) && o.max[1] > h + 0.05 && touch(o, all[k])))
    ) {
      g.forEach(k => out.set(k, g));
    }
  }
  return out;
};

/**
 * On a map with a sea (Landfall's variants, lot 5, 2026-12-20, the main session): the field's
 * debris a building may take the place of (WorldDef.cove's pieces of DEBRIS' kinds), each with its
 * mirror twin across the bases' middle line, as Highline's props; never the set piece on that line
 * (its own twin), the camps' crates, the boulders, the palms nor anything of a route. Elsewhere none.
 */
const debrisOf = (def: WorldDef): Map<number, number[]> => {
  const out = new Map<number, number[]>();
  if (def.water === undefined || !def.cove) {
    return out;
  }
  const mid = (def.teams[0].base[2] + def.teams[1].base[2]) / 2;
  const same = (u: number, v: number) => Math.abs(u - v) < 1e-6;
  const at = (min: Vec3, max: Vec3) =>
    def.brushes.findIndex(b =>
      [0, 1, 2].every(i => same(b.min[i], min[i]) && same(b.max[i], max[i])),
    );
  // Never one a pick-up stands on (the armour on a container's top).
  const picks = [def.packs, def.ammo, def.cells, def.vests, def.plates, def.furies].flatMap(
    l => l ?? [],
  );
  const holds = (p: { min: readonly number[]; max: readonly number[] }) =>
    picks.some(
      q =>
        q[0] >= p.min[0] - 1 &&
        q[0] <= p.max[0] + 1 &&
        q[2] >= p.min[2] - 1 &&
        q[2] <= p.max[2] + 1 &&
        Math.abs(q[1] - p.max[1]) < 1.5,
    );
  for (const p of def.cove.pieces) {
    if (holds(p)) {
      continue;
    }
    const camp = def.teams.some(
      t => Math.hypot(t.base[0] - p.min[0], t.base[2] - p.min[2]) < CAMP_R,
    );
    if (!DEBRIS.includes(p.kind) || camp || (p.min[2] < mid && p.max[2] > mid)) {
      continue;
    }
    const k = at(p.min as Vec3, p.max as Vec3);
    const t = at(
      [p.min[0], p.min[1], 2 * mid - p.max[2]],
      [p.max[0], p.max[1], 2 * mid - p.min[2]],
    );
    if (k >= 0 && t >= 0 && k !== t) {
      out.set(k, [k, t]);
    }
  }
  return out;
};

export const groundOf = (def: WorldDef, w = build(def)): Ground => {
  const lanes = lanesOf(def, w);
  const picks: Vec3[] = [
    ...(def.packs ?? []),
    ...(def.ammo ?? []),
    ...(def.cells ?? []),
    ...(def.vests ?? []),
    ...def.teams.flatMap(t => RACKS.flatMap(k => (t[k] ? [t[k]] : []))),
  ];
  const fixed: Vec3[] = [
    ...(def.plates ?? []),
    ...def.teams.flatMap(t => [t.base, ...t.spawns.map(([x, y, z]): Vec3 => [x, y, z])]),
  ];
  if (def.relief) {
    return {
      w,
      lanes,
      props: debrisOf(def),
      picks: [],
      fixed: [...fixed, ...picks, ...(def.furies ?? [])],
      rovers: (def.rovers ?? []).map(([x, y, z]): Vec3 => [x, y, z]),
    };
  }
  return { w, lanes, props: propsOf(w, lanes), picks, fixed, rovers: [] };
};

/** The props (Ground.props) building `i` takes the place of where `p` puts it, with their groups. */
export const takenBy = (g: Ground, i: number, p: Placed): number[] => {
  const hit = inside(g.w, grown(i, p, formOf(i, p).clear), p.at[1]);
  return [...new Set(hit.flatMap(k => g.props.get(k) ?? [k]))];
};

/**
 * Why building `i` cannot stand where `p` puts it, or none: on a leg's line, by a base or a spawn,
 * into a brush that is no prop, off a floor of one height. The pick-ups and racks by it move
 * (search.ts movesOf()).
 */
export const misfit = (g: Ground, i: number, p: Placed): string | undefined => {
  const f = formOf(i, p);
  const env = grown(i, p);
  const h = p.at[1];
  const near = (y: number) => y > h - 1 && y < env[1][1] + 1;
  if (g.lanes.some(([a, b]) => (near(a[1]) || near(b[1])) && segOff(env, a, b) < SITE_LANE)) {
    return 'leg';
  }
  if (g.fixed.some(q => near(q[1]) && offRect(env, q[0], q[2]) < SITE_ITEM)) {
    return 'item';
  }
  if (inside(g.w, grown(i, p, f.clear), h).some(k => !g.props.has(k))) {
    return 'brush';
  }
  return level(g.w, grown(i, p, f.floor), h) ? undefined : 'floor';
};
