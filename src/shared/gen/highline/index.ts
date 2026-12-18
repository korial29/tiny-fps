// A generated Highline (the user, 2026-12-16): a simplified variant for the conquest's lesser
// territories. Red's half is drawn as a grid of roofs (plan.ts), joined by bridges, stairs and
// jumps (connect.ts), dressed with its team's places and packs (place.ts), then mirrored across
// the centre line as Highline's is; the plaza on the line is written once. No DOM, no Node API.
import { box, flipAcross, roof, twinAcross } from '../../highline/brushes';
import { HIGHLINE } from '../../map';
import { mirror } from '../../routes/legs';
import { TEX } from '../../types';
import type { Brush, TeamDef, WorldDef } from '../../world';
import { draws } from '../random';
import type { Draw } from '../random';
import { connect } from './connect';
import { banners, building } from './dress';
import { ATTEMPTS, PALETTES, SLAB } from './data';
import type { Palette } from './data';
import { parapets } from './edges';
import { place, reserve } from './place';
import { routes } from './routes';
import { plan } from './plan';
import { walls } from './walls';
import type { Vec3 } from './types';

/**
 * A brush in the palette's colours where it has none of its own: glass and steel in theirs, the
 * rest in the first facade's. The team's paint keeps its colour.
 */
const tinted =
  (palette: Palette) =>
  (b: Brush): Brush =>
    b.tint
      ? b
      : {
          ...b,
          tint:
            b.side === TEX.GLASS
              ? palette.glass
              : b.side === TEX.STEEL || b.side === TEX.METAL
                ? palette.steel
                : palette.facades[0],
        };

/** Red's half laid out, joined and dressed: drawn again, ATTEMPTS times at most, until one fits. */
const lay = (d: Draw, palette: Palette) => {
  for (let k = 0; k < ATTEMPTS; k++) {
    const p = plan(d);
    if (p) {
      reserve(p.blocks[0]);
    }
    const c = p && connect(d, p);
    const v = p && c && walls(d, p);
    const o = p && v && place(d, p, c.passes, palette.glass, palette.steel);
    if (p && c && v && o) {
      return { p, c, v, o };
    }
  }
  return undefined;
};

/**
 * The map drawn from `seed`, unchecked (gen/validate.ts); none when the draw cannot be joined or
 * dressed. `look` sets the palette (an index in PALETTES) over the one drawn, the layout kept: the
 * shots harness's palette sheet.
 */
export const highlineOf = (seed: number, look?: number): WorldDef | undefined => {
  const d = draws(seed);
  const drawn = d.pick(PALETTES);
  const palette = look === undefined ? drawn : PALETTES[look];
  const laid = lay(d, palette);
  if (!laid) {
    return undefined;
  }
  const { p, c, v, o } = laid;
  const { zed, width, blocks } = p;
  const length = 2 * zed;
  const flip = flipAcross(length);
  const twin = twinAcross(length);
  const plaza = blocks[p.plaza];
  const built = [
    ...blocks.filter(b => b.kind !== 'plaza').map(b => building(d, b, palette)),
    ...c.brushes,
    ...o.brushes,
    ...v.half,
    ...blocks.filter(b => b.kind !== 'plaza').flatMap(b => parapets(b, palette.trim)),
  ];
  // The tower's own brush comes first: its banners hang on it.
  const half = [...built, ...banners(blocks[0], built.slice(1))];
  const [px0, , px1, pz1] = plaza.q;
  // The bridge is a steel deck over the street; the other plazas a building's roof.
  const centre = [
    p.shape === 'bridge'
      ? box([px0, plaza.h - SLAB, length - pz1], [px1, plaza.h, pz1], TEX.STEEL)
      : roof(px0, length - pz1, px1, pz1, plaza.h, TEX.CONCRETE),
    ...parapets(plaza, palette.trim),
    ...parapets(plaza, palette.trim).map(flip),
    ...o.plaza,
    ...o.plaza.map(flip),
    ...v.centre,
  ];
  const red: TeamDef = {
    base: o.base,
    spawns: o.spawns,
    rack: o.rack,
    blade: o.blade,
    rail: o.rail,
    rifle: o.rifle,
    flak: o.flak,
    rocket: o.rocket,
  };
  const blue: TeamDef = {
    base: twin(o.base),
    spawns: o.spawns.map(([x, y, z, yaw]) => [x, y, length - z, yaw + Math.PI]),
    ...(Object.fromEntries(
      (['rack', 'blade', 'rail', 'rifle', 'flak', 'rocket'] as const).map(k => [k, twin(red[k]!)]),
    ) as Record<'rack' | 'blade' | 'rail' | 'rifle' | 'flak' | 'rocket', Vec3>),
  };
  const both = (l: Vec3[]) => [...l, ...l.map(twin)];
  return {
    ...HIGHLINE,
    look: `rooftops:${PALETTES.indexOf(palette)}`,
    tag: `Rooftops · ${Math.round(width)} × ${Math.round(length)} m`,
    lore: undefined,
    brushes: [...half, ...half.map(flip), ...centre].map(tinted(palette)),
    sun: palette.sun,
    sky: palette.sky,
    fog: palette.fog,
    teams: [red, blue],
    packs: [...both(o.packs), ...o.line.packs],
    ammo: [...both(o.ammo), ...o.line.ammo],
    cells: [...both(o.cells), ...o.line.cells],
    vests: o.line.vests,
    furies: [],
    plates: [],
    routes: routes(p, c.passes, o.base),
    jumps: [
      ...c.jumps,
      ...c.jumps.map(({ from, legs }) => ({
        from: twin(from),
        legs: legs.map(l => mirror(l, length)),
      })),
    ],
  };
};
