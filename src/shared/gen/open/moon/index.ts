// Tranquility's setting of the open maps (gen/open/, the user, 2026-12-22): a mining site levelled
// on a rise of the crater's floor, its squares and raised pads plated, craters and rilles with a
// bank round them, half gravity. No spaceship of its own, no station and no dome to fight in: the
// tactics bring the vehicles. Every brush is a ghost: the client draws the ground and the base over them
// (client/moonscape/open/). No DOM, no Node API.
import { far } from '../../../maths/far';
import { TEAM_TINT } from '../../../map';
import { MOON_SURVIVAL } from '../../../moon';
import { TEX } from '../../../types';
import type { Brush, WorldDef } from '../../../world';
import { PALETTES } from '../../moon/data';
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
import { CLUMPS, clumpBrushes } from './clumps';
import { DECK, FLOORS, FOOTING, GAP, GROUND, KILL, LOOKS, SUN_LOW } from './data';
import { carve, PLANS } from './plans';

const { STONE, METAL, CONCRETE } = TEX;
const [RED, BLUE] = TEAM_TINT;

const floors = (plan: Laid, regolith: Vec3): Floor[] => {
  const look: Record<number, [top: number, tint: Vec3]> = {
    [SURF.ROOF]: [STONE, regolith],
    [SURF.AVENUE]: [STONE, regolith],
    [SURF.GARDEN]: [STONE, regolith],
    [SURF.PLAZA]: [CONCRETE, FLOORS.plaza],
    [SURF.DECK]: [METAL, FLOORS.deck],
    [SURF.BRIDGE]: [METAL, FLOORS.bridge],
  };
  return merged(plan.raster).map(({ q, h, surf }) => ({
    q,
    h,
    top: look[surf][0],
    tint: look[surf][1],
    surf,
  }));
};

/** Drawn by the client; a step on the ground sounds of regolith, not of concrete. */
const ghost = (b: Brush): Brush => ({
  ...b,
  top: b.top === CONCRETE ? STONE : b.top,
  side: b.side === CONCRETE ? STONE : b.side,
  ghost: true,
});

/** The palette's sun, lifted to SUN_LOW: from above, long shadows read as cover. */
const sunOf = ([x, y, z]: Vec3): Vec3 => {
  const s = Math.hypot(x, y, z);
  const up = Math.max(y / s, SUN_LOW);
  const k = Math.sqrt(1 - up * up) / far(x, z);
  return [x * k, up, z * k];
};

const build = (plan: Laid, d: Draw): WorldDef => {
  const p = d.pick(LOOKS);
  const walls = edges(plan.raster);
  const half = items(d, plan, GROUND);
  const ground = slabs(plan, GROUND, FOOTING, DECK);
  return {
    ...MOON_SURVIVAL,
    look: `open:${PALETTES.indexOf(p)}`,
    tag: `Mining site · ${plan.w} × ${plan.l} m`,
    lore: undefined,
    // The tints of what is drawn from the plan alone: no brush wears them.
    tints: [p.regolith, FLOORS.plaza, FLOORS.deck, FLOORS.bridge],
    brushes: [
      ...ground,
      ...plan.ramps.flatMap(r => treads(r, plan.raise, GROUND, FOOTING)),
      ...parapets(walls, GROUND, FLOORS.plaza),
      ...banners(plan, GROUND, [RED, BLUE]),
      ...plan.clumps.flatMap(c => clumpBrushes(c, GROUND + c.h)),
    ].map(ghost),
    sun: { dir: sunOf(p.sun.dir), color: p.sun.color },
    sky: p.sky,
    floor: KILL,
    teams: [team(plan, 0, GROUND), team(plan, 1, GROUND)],
    ...twins(plan, half),
    furies: [],
    plates: [],
    // The hand-made map's own, where its ground and its base are not: its relief, its parked rovers,
    // its airlocks, the edge of space.
    relief: undefined,
    crater: undefined,
    rovers: undefined,
    doors: undefined,
    seam: undefined,
    routes: undefined,
    jumps: undefined,
    open: {
      kind: plan.kind,
      ground: GROUND,
      raise: plan.raise,
      ramps: plan.ramps,
      clumps: plan.clumps,
      pools: poolsOf(plan, GROUND),
      floors: floors(plan, p.regolith),
      slabs: ground.length,
      walls,
      marks: marksOf(plan),
      tints: {
        trim: FLOORS.plaza,
        paint: FLOORS.bridge,
        deck: FLOORS.deck,
        wall: p.regolith,
      },
      site: {
        placed: [placedOf(plan, 0, GROUND), placedOf(plan, 1, GROUND), placedOf(plan, 2, GROUND)],
        moves: [],
        cleared: [],
      },
    },
  };
};

export const MOON_OPEN: Setting = { clumps: CLUMPS, gap: GAP, plans: PLANS, carve, build };
