// A generated Highline (the user, 2026-12-16): a simplified variant for the conquest's lesser
// territories. Red's half is drawn as a grid of roofs (plan.ts), joined by bridges, stairs and
// jumps (connect.ts), dressed with its team's places and packs (place.ts), then mirrored across
// the centre line as Highline's is; the plaza on the line is written once. No DOM, no Node API.
import { flipAcross, roof, twinAcross } from '../../highline/brushes';
import { HIGHLINE } from '../../map';
import { mirror } from '../../routes/legs';
import { TEX } from '../../types';
import type { TeamDef, WorldDef } from '../../world';
import { draws } from '../random';
import { connect } from './connect';
import { parapets } from './edges';
import { place } from './place';
import { plan } from './plan';
import { walls } from './walls';
import type { Vec3 } from './types';

/** The sides a roof's facade takes, drawn a building. */
const FACADES = [TEX.CONCRETE, TEX.GLASS, TEX.STEEL, TEX.CONCRETE];

/** The map drawn from `seed`, unchecked (gen/validate.ts); none when the draw cannot be joined or dressed. */
export const highlineOf = (seed: number): WorldDef | undefined => {
  const d = draws(seed);
  const p = plan(d);
  const c = p && connect(d, p);
  const v = p && c && walls(d, p);
  const o = p && v && place(d, p);
  if (!p || !c || !v || !o) {
    return undefined;
  }
  const { zed, width, blocks } = p;
  const length = 2 * zed;
  const flip = flipAcross(length);
  const twin = twinAcross(length);
  const plaza = blocks[p.plaza];
  const half = [
    ...blocks
      .filter(b => b.kind !== 'plaza')
      .map(({ q: [x0, z0, x1, z1], h, kind }) =>
        roof(x0, z0, x1, z1, h, kind === 'tower' ? TEX.GLASS : d.pick(FACADES)),
      ),
    ...c.brushes,
    ...o.brushes,
    ...v.half,
    ...blocks.filter(b => b.kind !== 'plaza').flatMap(parapets),
  ];
  const [px0, , px1, pz1] = plaza.q;
  const centre = [
    roof(px0, length - pz1, px1, pz1, plaza.h, TEX.CONCRETE),
    ...parapets(plaza),
    ...parapets(plaza).map(flip),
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
    tag: `Rooftops · ${Math.round(width)} × ${Math.round(length)} m`,
    lore: undefined,
    brushes: [...half, ...half.map(flip), ...centre],
    teams: [red, blue],
    packs: [...both(o.packs), ...o.line.packs],
    ammo: [...both(o.ammo), ...o.line.ammo],
    cells: [...both(o.cells), ...o.line.cells],
    vests: o.line.vests,
    furies: [],
    plates: [],
    jumps: [
      ...c.jumps,
      ...c.jumps.map(({ from, legs }) => ({
        from: twin(from),
        legs: legs.map(l => mirror(l, length)),
      })),
    ],
  };
};
