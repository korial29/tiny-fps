// Seraphfall's setting of the open maps (gen/open/, the user, 2026-12-22): the floor of the angel's
// fallen sanctuary, whole and flat, over a lake of lava; its courts, its processional ways, low
// choirs with ramps, iron bridges, chasms with parapets round them. Every brush is a ghost: the
// client draws the stone over them (client/seraph/open/). No DOM, no Node API.
import { BLUE, RED } from '../../../seraph/constants';
import { SERAPH } from '../../../seraph';
import { TEX } from '../../../types';
import type { Brush, WorldDef } from '../../../world';
import type { Draw } from '../../random';
import { PALETTES } from '../../seraph/data';
import { banners, items, team, twins } from '../camp';
import { edges, merged } from '../cells';
import { slabs, treads } from '../floors';
import { marksOf } from '../marks';
import { poolsOf } from '../pools';
import { placedOf } from '../raster';
import { SURF } from '../types';
import type { Floor, Laid, Setting, Vec3 } from '../types';
import { parapets } from '../walls';
import { CLUMPS, clumpBrushes } from './clumps';
import { DECK, FLOORS, FOOTING, GAP, GROUND, HAZE, HUE, KILL } from './data';
import { PLANS } from './plans';

const { STONE, METAL, ROCK } = TEX;

/** Each surface's texture (what a step on it sounds and a shot on it throws) and its colour. */
const LOOK: Record<number, [top: number, tint: Vec3]> = {
  [SURF.ROOF]: [STONE, FLOORS.roof],
  [SURF.AVENUE]: [STONE, FLOORS.avenue],
  [SURF.PLAZA]: [STONE, FLOORS.plaza],
  [SURF.DECK]: [STONE, FLOORS.deck],
  [SURF.BRIDGE]: [METAL, FLOORS.bridge],
  [SURF.GARDEN]: [ROCK, FLOORS.garden],
};

const floors = (plan: Laid): Floor[] =>
  merged(plan.raster).map(({ q, h, surf }) => ({
    q,
    h,
    top: LOOK[surf][0],
    tint: LOOK[surf][1],
    surf,
  }));

/** A palette's tint of its stone and its rock, HUE of it; its lava's whole. */
const hues = ({ bone, rock, lava }: (typeof PALETTES)[number]['tint']) => {
  const soft = (t: Vec3) => t.map(v => 1 + HUE * (v - 1)) as Vec3;
  return { bone: soft(bone), rock: soft(rock), lava };
};

const ghost = (b: Brush): Brush => ({ ...b, ghost: true });

const build = (plan: Laid, d: Draw): WorldDef => {
  const p = d.pick(PALETTES);
  const walls = edges(plan.raster);
  const half = items(d, plan, GROUND);
  const ground = slabs(plan, GROUND, FOOTING, DECK);
  const s = Math.hypot(...p.sun.dir);
  return {
    ...SERAPH,
    look: `open:${PALETTES.indexOf(p)}`,
    tag: `Sanctuary · ${plan.w} × ${plan.l} m`,
    lore: undefined,
    brushes: [
      ...ground,
      ...plan.ramps.flatMap(r => treads(r, plan.raise, GROUND, FOOTING)),
      ...parapets(walls, GROUND, FLOORS.plaza),
      ...banners(plan, GROUND, [RED, BLUE]),
      ...plan.clumps.flatMap(c => clumpBrushes(c, GROUND + c.h)),
    ].map(ghost),
    sun: { dir: p.sun.dir.map(v => v / s) as Vec3, color: p.sun.color },
    sky: p.sky,
    fog: [p.fog[0], p.fog[1], p.fog[2], p.fog[3] * HAZE],
    floor: KILL,
    teams: [team(plan, 0, GROUND), team(plan, 1, GROUND)],
    ...twins(plan, half),
    furies: [],
    plates: [],
    rankPlates: undefined,
    fires: [],
    routes: undefined,
    jumps: undefined,
    open: {
      kind: plan.kind,
      ground: GROUND,
      raise: plan.raise,
      ramps: plan.ramps,
      clumps: plan.clumps,
      pools: poolsOf(plan, GROUND),
      floors: floors(plan),
      slabs: ground.length,
      walls,
      marks: marksOf(plan),
      tints: { trim: FLOORS.plaza, paint: FLOORS.garden, deck: FLOORS.deck, wall: FLOORS.roof },
      hues: hues(p.tint),
      site: {
        placed: [placedOf(plan, 0, GROUND), placedOf(plan, 1, GROUND), placedOf(plan, 2, GROUND)],
        moves: [],
        cleared: [],
      },
    },
  };
};

export const SERAPH_OPEN: Setting = { clumps: CLUMPS, gap: GAP, plans: PLANS, build };
