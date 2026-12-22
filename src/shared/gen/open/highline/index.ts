// Highline's setting of the open maps (gen/open/): one wide roof over the city, avenues, plazas and
// low decks in its concrete, steel and glass, light wells down to the street, parapets round them.
// The laid plan's cells become as few boxes as they merge into. No DOM, no Node API.
import { BASE, BLUE, RED } from '../../../highline/constants';
import { HIGHLINE } from '../../../map';
import { TEX } from '../../../types';
import type { Brush, WorldDef } from '../../../world';
import { PALETTES } from '../../highline/data';
import type { Palette } from '../../highline/data';
import type { Draw } from '../../random';
import { edges, merged } from '../cells';
import { banners, items, team, twins } from '../camp';
import { slabs, treads } from '../floors';
import { marksOf } from '../marks';
import { poolsOf } from '../pools';
import { parapets } from '../walls';
import { placedOf } from '../raster';
import { SURF } from '../types';
import type { Floor, Laid, Setting, Vec3 } from '../types';
import { CLUMPS, clumpBrushes } from './clumps';
import {
  ASPHALT,
  DECK,
  DECK_PAINT,
  GROUND,
  HAZE,
  LAWN,
  LOOKS,
  PLAZA_TONE,
  ROOF_TONE,
  UNDER,
} from './data';

const toned = (c: Vec3, k: number) => c.map(v => v * k) as Vec3;

/** The raised level's paint: it tells itself from the ground from above. */
const deckOf = (p: Palette) =>
  p.high.map((v, i) => v * DECK_PAINT + p.trim[i] * 0.35 * (1 - DECK_PAINT)) as Vec3;

/** The floors as they are drawn, by surface. */
const floors = (plan: Laid, p: Palette): Floor[] => {
  const look: Record<number, [top: number, tint: Vec3]> = {
    [SURF.ROOF]: [TEX.CONCRETE, toned(p.facades[0], ROOF_TONE)],
    [SURF.AVENUE]: [TEX.CONCRETE, ASPHALT],
    [SURF.PLAZA]: [TEX.TILE, toned(p.facades[0], PLAZA_TONE)],
    [SURF.DECK]: [TEX.PAINT, deckOf(p)],
    [SURF.BRIDGE]: [TEX.STEEL, p.steel],
    [SURF.GARDEN]: [TEX.PAINT, LAWN],
  };
  return merged(plan.raster).map(({ q, h, surf }) => ({
    q,
    h,
    top: look[surf][0],
    tint: look[surf][1],
  }));
};

/** The ramps' treads, and what stands under them. */
const climbs = (plan: Laid, p: Palette): Brush[] =>
  plan.ramps.flatMap(r => {
    // What stands under the slope, just under the ground's level: drawn, never touched.
    const foot: Brush = {
      min: [r.q[0], BASE, r.q[1]],
      max: [r.q[2], GROUND - UNDER, r.q[3]],
      top: TEX.CONCRETE,
      side: TEX.CONCRETE,
      tint: p.facades[0],
    };
    return [foot, ...treads(r, plan.raise, GROUND, BASE)];
  });

const build = (plan: Laid, d: Draw): WorldDef => {
  const p = d.pick(LOOKS);
  const { w, l } = plan;
  const walls = edges(plan.raster);
  const half = items(d, plan, GROUND);
  const ground = slabs(plan, GROUND, BASE, DECK);
  const drawn = floors(plan, p);
  return {
    ...HIGHLINE,
    look: `open:${PALETTES.indexOf(p)}`,
    tag: `Rooftops · ${w} × ${l} m`,
    lore: undefined,
    // The tints of what is drawn from the plan alone: no brush wears them (MAX_TINTS in all).
    tints: [
      ...new Map(
        [p.facades[0], deckOf(p), p.trim, p.paints[0], ...drawn.map(f => f.tint)].map(t => [
          String(t),
          t,
        ]),
      ).values(),
    ],
    brushes: [
      ...ground,
      ...climbs(plan, p),
      ...parapets(walls, GROUND, p.trim),
      ...banners(plan, GROUND, [RED, BLUE]),
      ...plan.clumps.flatMap(c => clumpBrushes(c, GROUND + c.h, p)),
    ],
    sun: p.sun,
    sky: p.sky,
    fog: [p.fog[0], p.fog[1], p.fog[2], p.fog[3] * HAZE],
    teams: [team(plan, 0, GROUND), team(plan, 1, GROUND)],
    ...twins(plan, half),
    furies: [],
    plates: [],
    routes: undefined,
    jumps: undefined,
    open: {
      kind: plan.kind,
      ground: GROUND,
      raise: plan.raise,
      ramps: plan.ramps,
      clumps: plan.clumps,
      pools: poolsOf(plan, GROUND),
      floors: drawn,
      slabs: ground.length,
      walls,
      marks: marksOf(plan),
      tints: { trim: p.trim, paint: p.paints[0], deck: deckOf(p), wall: p.facades[0] },
      site: {
        placed: [placedOf(plan, 0, GROUND), placedOf(plan, 1, GROUND), placedOf(plan, 2, GROUND)],
        moves: [],
        cleared: [],
      },
    },
  };
};

export const HIGHLINE_OPEN: Setting = { clumps: CLUMPS, build };
