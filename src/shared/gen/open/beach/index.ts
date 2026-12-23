// Landfall's setting of the open maps (gen/open/, the user, 2026-12-22): a clearing between the sea and
// the jungle, a Maya town's squares and platforms on it, cenotes and rivers with bridges. The hand-made
// map's sky, sea and sand, none of its relief, wreck or bunker; the tactics bring the vehicles. Every
// brush is a ghost: the client draws the sand, the stone and the water over them
// (client/landfall/open/). No DOM, no Node API.
import { far } from '../../../maths/far';
import { BEACH } from '../../../beach';
import { TEAM_TINT } from '../../../map';
import { TEX } from '../../../types';
import type { Brush, WorldDef } from '../../../world';
import { PALETTES } from '../../beach/data';
import type { Draw } from '../../random';
import { banners, items, team, twins } from '../camp';
import { edges, merged } from '../cells';
import { slabs, treads } from '../floors';
import { marksOf } from '../marks';
import { poolsOf } from '../pools';
import { placedOf } from '../raster';
import { SURF } from '../types';
import type { Floor, Laid, Setting, Vec3 } from '../types';
import { parapets } from '../walls';
import { CLUMPS, clumpBrushes, sow } from './clumps';
import {
  DECK,
  FLOORS,
  FOOTING,
  GAP,
  GROUND,
  HAZE,
  KILL,
  LOOKS,
  PALEST,
  SUN_LOW,
  TURF,
  WARM,
  WATER,
} from './data';
import { carve, PLANS } from './plans';

const { STONE, ROCK, WOOD, CONCRETE, STEEL } = TEX;

const floors = (plan: Laid, sand: Vec3): Floor[] => {
  const look: Record<number, [top: number, tint: Vec3]> = {
    [SURF.ROOF]: [STONE, sand],
    [SURF.AVENUE]: [STONE, sand],
    [SURF.GARDEN]: [STONE, sand],
    [SURF.PLAZA]: [ROCK, FLOORS.plaza],
    [SURF.DECK]: [ROCK, FLOORS.deck],
    [SURF.BRIDGE]: [WOOD, FLOORS.bridge],
  };
  return merged(plan.raster).map(({ q, h, surf }) => ({
    q,
    h,
    top: look[surf][0],
    tint: look[surf][1],
    surf,
  }));
};

/** Drawn by the client; a step on the ground sounds of sand and one on a bridge of planks, not of concrete and steel. */
const HEARD: Record<number, number> = { [CONCRETE]: STONE, [STEEL]: WOOD };
const ghost = (b: Brush): Brush => ({
  ...b,
  top: HEARD[b.top] ?? b.top,
  side: HEARD[b.side] ?? b.side,
  ghost: true,
});

/** The palette's sun, lifted to SUN_LOW: from above, long shadows read as cover. */
const sunOf = ([x, y, z]: Vec3): Vec3 => {
  const s = Math.hypot(x, y, z);
  const up = Math.max(y / s, SUN_LOW);
  const k = Math.sqrt(1 - up * up) / far(x, z);
  return [x * k, up, z * k];
};

/** The palette's sand, brought down to PALEST and WARM. */
const sandOf = ([pale, litter]: [Vec3, Vec3]): [Vec3, Vec3] => {
  const k = Math.min(1, (3 * PALEST) / (pale[0] + pale[1] + pale[2]));
  const [r, g, b] = pale.map(v => v * k);
  return [[r, g, Math.min(b, WARM * r)], litter];
};

/** No grass of the map's own: the client lays it by the plan. One function, so that two draws of a seed are equal. */
const BARE = () => 0;

const build = (plan: Laid, d: Draw): WorldDef => {
  const p = d.pick(LOOKS);
  const sand = sandOf(p.sand);
  const walls = edges(plan.raster);
  const half = items(d, plan, GROUND);
  const ground = slabs(plan, GROUND, GROUND - FOOTING, DECK);
  const [r, g, b, haze] = p.fog;
  return {
    ...BEACH,
    look: `open:${PALETTES.indexOf(p)}`,
    tag: `Clearing · ${plan.w} × ${plan.l} m`,
    lore: undefined,
    // The tints of what is drawn from the plan alone: no brush wears them.
    tints: [sand[0], FLOORS.plaza, FLOORS.deck, FLOORS.bridge],
    brushes: [
      ...ground,
      ...plan.ramps.flatMap(q => treads(q, plan.raise, GROUND, GROUND - FOOTING)),
      ...parapets(walls, GROUND, FLOORS.plaza),
      ...banners(plan, GROUND, [TEAM_TINT[0], TEAM_TINT[1]]),
      ...plan.clumps.flatMap(c => clumpBrushes(c, GROUND + c.h)),
    ].map(ghost),
    sun: { dir: sunOf(p.sun.dir), color: p.sun.color },
    sky: p.sky,
    fog: [r, g, b, Math.min(haze, HAZE)],
    // The palette's sand, sea and grass for the shaders (client/landfall/shader.ts).
    cove: {
      pieces: [],
      rocks: [],
      isles: [],
      palms: [],
      smokes: [],
      sand,
      sea: p.sea,
      turf: { rgb: TURF, at: BARE },
    },
    floor: KILL,
    teams: [team(plan, 0, GROUND), team(plan, 1, GROUND)],
    ...twins(plan, half),
    furies: [],
    plates: [],
    // The hand-made map's own, where its ground, its wreck and its bunker are not. No water either:
    // the walls keep everyone out of it.
    relief: undefined,
    water: undefined,
    station: undefined,
    fires: undefined,
    rovers: undefined,
    drives: undefined,
    routes: undefined,
    jumps: undefined,
    open: {
      kind: plan.kind,
      ground: GROUND,
      raise: plan.raise,
      water: WATER,
      ramps: plan.ramps,
      clumps: plan.clumps,
      pools: poolsOf(plan, GROUND),
      floors: floors(plan, sand[0]),
      slabs: ground.length,
      walls,
      marks: marksOf(plan),
      tints: {
        trim: FLOORS.plaza,
        paint: FLOORS.bridge,
        deck: FLOORS.deck,
        wall: sand[0],
      },
      site: {
        placed: [placedOf(plan, 0, GROUND), placedOf(plan, 1, GROUND), placedOf(plan, 2, GROUND)],
        moves: [],
        cleared: [],
      },
    },
  };
};

export const BEACH_OPEN: Setting = { clumps: CLUMPS, gap: GAP, plans: PLANS, carve, sow, build };
