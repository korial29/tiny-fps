// Highline's setting of the open maps (gen/open/): one wide roof over the city, avenues, plazas and
// low decks in its concrete, steel and glass, light wells down to the street, parapets round them.
// The laid plan's cells become as few boxes as they merge into. No DOM, no Node API.
import { BASE, BLUE, RED } from '../../../highline/constants';
import { HIGHLINE } from '../../../map';
import { TEX } from '../../../types';
import type { Brush, Spawn, TeamDef, WorldDef } from '../../../world';
import { PALETTES } from '../../highline/data';
import type { Palette } from '../../highline/data';
import type { Draw } from '../../random';
import { BASE_IN, TREAD, WALL_T } from '../data';
import { poolsOf } from '../pools';
import { climb, each, placedOf } from '../raster';
import { SOLID, SURF } from '../types';
import type { Floor, Laid, Setting, Vec3 } from '../types';
import { edges, merged } from './cells';
import { CLUMPS, clumpBrushes } from './clumps';
import {
  AMMO,
  ASPHALT,
  BANNER,
  BANNER_H,
  BANNER_T,
  CELLS,
  DECK,
  DECK_PAINT,
  GROUND,
  HAZE,
  ITEM_CLEAR,
  ITEM_GAP,
  LAWN,
  LOOKS,
  PACKS,
  PLAZA_TONE,
  RACK_X,
  RACK_Z,
  ROOF_TONE,
  SPAWN_ROWS,
  SPAWN_X,
  UNDER,
  VESTS,
} from './data';
import { marksOf } from './marks';
import { parapets } from './walls';

const toned = (c: Vec3, k: number) => c.map(v => v * k) as Vec3;

/** The raised level's paint: it tells itself from the ground from above. */
const deckOf = (p: Palette) =>
  p.high.map((v, i) => v * DECK_PAINT + p.trim[i] * 0.35 * (1 - DECK_PAINT)) as Vec3;

/**
 * The floors the bodies stand on, a box a rectangle of one height: few and large, so that the bots'
 * mesh is simple and their ways straight. Not drawn: floors() are.
 */
const slabs = (plan: Laid): Brush[] =>
  merged(plan.raster, true).map(({ q: [x0, z0, x1, z1], h, surf }): Brush => {
    const steel = surf === SURF.BRIDGE;
    return {
      min: [x0, steel ? GROUND + h - DECK : BASE, z0],
      max: [x1, GROUND + h, z1],
      top: steel ? TEX.STEEL : TEX.CONCRETE,
      side: steel ? TEX.STEEL : TEX.CONCRETE,
    };
  });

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

/** The ramps' treads, for the bodies and the wheels: not drawn, the client draws one slope through them. */
const treads = (plan: Laid, p: Palette): Brush[] =>
  plan.ramps.flatMap(r => {
    const x = r.way[0] === 'x';
    const [a, b] = x ? [r.q[0], r.q[2]] : [r.q[1], r.q[3]];
    // What stands under the slope, just under the ground's level: drawn, never touched.
    const foot: Brush = {
      min: [r.q[0], BASE, r.q[1]],
      max: [r.q[2], GROUND - UNDER, r.q[3]],
      top: TEX.CONCRETE,
      side: TEX.CONCRETE,
      tint: p.facades[0],
    };
    const steps = Array.from({ length: Math.round((b - a) / TREAD) }, (_, i): Brush => {
      const [s0, s1] = [a + i * TREAD, a + (i + 1) * TREAD];
      const m = (s0 + s1) / 2;
      const y = GROUND + climb(r, m, m) * plan.raise;
      return {
        min: x ? [s0, BASE, r.q[1]] : [r.q[0], BASE, s0],
        max: x ? [s1, y, r.q[3]] : [r.q[2], y, s1],
        top: TEX.CONCRETE,
        side: TEX.CONCRETE,
        ghost: true,
      };
    });
    return [foot, ...steps];
  });

/** Red's pick-ups, on clear level floor, ITEM_GAP apart and from their twins, the bases and the points. */
const items = (d: Draw, plan: Laid): Vec3[] => {
  const { raster: r, w, l } = plan;
  const out: Vec3[] = [];
  const taken: [number, number][] = [...plan.points];
  for (let t = 0; t < 4000 && out.length < PACKS + AMMO + CELLS + VESTS; t++) {
    const [x, z] = [d.int([4, w - 4]), d.int([Math.floor(l / 2), l - 30])];
    const h = r.h[x + z * w];
    let ok =
      Math.hypot(x - w / 2, z - l / 2) * 2 >= ITEM_GAP &&
      Math.hypot(x - plan.bases[0][0], z - plan.bases[0][1]) > ITEM_GAP + 6 &&
      taken.every(([u, v]) => Math.hypot(u - x, v - z) >= ITEM_GAP);
    each(r, [x - ITEM_CLEAR, z - ITEM_CLEAR, x + ITEM_CLEAR, z + ITEM_CLEAR], i => {
      ok &&= r.solid[i] === SOLID.FREE && r.h[i] === h && !r.sloped[i];
    });
    if (ok) {
      out.push([x, GROUND + h, z]);
      taken.push([x, z], [w - x, l - z]);
    }
  }
  return out;
};

/** Red's team round its flag, or blue's: the half turn of it. */
const team = (plan: Laid, side: 0 | 1): TeamDef => {
  const [bx, bz] = plan.bases[0];
  const at = (dx: number, dz: number): Vec3 =>
    side ? [plan.w - bx - dx, GROUND, plan.l - bz - dz] : [bx + dx, GROUND, bz + dz];
  const rack = (k: keyof typeof RACK_X) => at(RACK_X[k], RACK_Z);
  return {
    base: at(0, 0),
    spawns: SPAWN_ROWS.flatMap(z => SPAWN_X.map((x): Spawn => [...at(x, z), side ? Math.PI : 0])),
    rack: rack('rack'),
    blade: rack('blade'),
    rail: rack('rail'),
    rifle: rack('rifle'),
    flak: rack('flak'),
    rocket: rack('rocket'),
  };
};

/** The team's colour at its end: a painted wall against the parapet behind its spawns. */
const banners = (plan: Laid): Brush[] =>
  ([RED, BLUE] as const).map((tint, side): Brush => {
    const [bx, bz] = plan.bases[side];
    const s = side ? -1 : 1;
    const [a, b] = [bz + s * (BASE_IN - WALL_T), bz + s * (BASE_IN - WALL_T - BANNER_T)];
    return {
      min: [bx - BANNER, GROUND, Math.min(a, b)],
      max: [bx + BANNER, GROUND + BANNER_H, Math.max(a, b)],
      top: TEX.PAINT,
      side: TEX.PAINT,
      tint,
      sheer: true,
      slick: true,
    };
  });

const build = (plan: Laid, d: Draw): WorldDef => {
  const p = d.pick(LOOKS);
  const { w, l } = plan;
  const walls = edges(plan.raster);
  const half = items(d, plan);
  const ground = slabs(plan);
  const drawn = floors(plan, p);
  const cut = (a: number, n: number) => {
    const s = half.slice(a, a + n);
    return [...s, ...s.map(([x, y, z]): Vec3 => [w - x, y, l - z])];
  };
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
      ...treads(plan, p),
      ...parapets(walls, p.trim),
      ...banners(plan),
      ...plan.clumps.flatMap(c => clumpBrushes(c, GROUND + c.h, p)),
    ],
    sun: p.sun,
    sky: p.sky,
    fog: [p.fog[0], p.fog[1], p.fog[2], p.fog[3] * HAZE],
    teams: [team(plan, 0), team(plan, 1)],
    packs: cut(0, PACKS),
    ammo: cut(PACKS, AMMO),
    cells: cut(PACKS + AMMO, CELLS),
    vests: cut(PACKS + AMMO + CELLS, VESTS),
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
