// What an open map lays for its two teams on its plan: the flags, the spawns and the racks round
// them, the pick-ups and their twins. No setting's own. No DOM, no Node API.
import { far } from '../../maths/far';
import { TEX } from '../../types';
import type { Brush, Spawn, TeamDef } from '../../world';
import type { Draw } from '../random';
import {
  AMMO,
  BANNER,
  BANNER_H,
  BANNER_T,
  BASE_IN,
  CELLS,
  ITEM_CLEAR,
  ITEM_GAP,
  PACKS,
  RACK_X,
  RACK_Z,
  SPAWN_ROWS,
  SPAWN_X,
  VESTS,
  WALL_T,
} from './data';
import { each } from './raster';
import { SOLID } from './types';
import type { Laid, Vec3 } from './types';

/** Red's pick-ups, on clear level floor, ITEM_GAP apart and from their twins, the bases and the points. */
export const items = (d: Draw, plan: Laid, ground: number): Vec3[] => {
  const { raster: r, w, l } = plan;
  const out: Vec3[] = [];
  const taken: [number, number][] = [...plan.points];
  for (let t = 0; t < 4000 && out.length < PACKS + AMMO + CELLS + VESTS; t++) {
    const [x, z] = [d.int([4, w - 4]), d.int([Math.floor(l / 2), l - 30])];
    const h = r.h[x + z * w];
    let ok =
      far(x - w / 2, z - l / 2) * 2 >= ITEM_GAP &&
      far(x - plan.bases[0][0], z - plan.bases[0][1]) > ITEM_GAP + 6 &&
      taken.every(([u, v]) => far(u - x, v - z) >= ITEM_GAP);
    each(r, [x - ITEM_CLEAR, z - ITEM_CLEAR, x + ITEM_CLEAR, z + ITEM_CLEAR], i => {
      ok &&= r.solid[i] === SOLID.FREE && r.h[i] === h && !r.sloped[i];
    });
    if (ok) {
      out.push([x, ground + h, z]);
      taken.push([x, z], [w - x, l - z]);
    }
  }
  return out;
};

/** Red's team round its flag, or blue's: the half turn of it. */
export const team = (plan: Laid, side: 0 | 1, ground: number): TeamDef => {
  const [bx, bz] = plan.bases[0];
  const at = (dx: number, dz: number): Vec3 =>
    side ? [plan.w - bx - dx, ground, plan.l - bz - dz] : [bx + dx, ground, bz + dz];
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

/** Red's pick-ups `half` (items()) by kind, each with its half turn. */
export const twins = ({ w, l }: Laid, half: Vec3[]) => {
  const cut = (a: number, n: number) => {
    const s = half.slice(a, a + n);
    return [...s, ...s.map(([x, y, z]): Vec3 => [w - x, y, l - z])];
  };
  return {
    packs: cut(0, PACKS),
    ammo: cut(PACKS, AMMO),
    cells: cut(PACKS + AMMO, CELLS),
    vests: cut(PACKS + AMMO + CELLS, VESTS),
  };
};

/** The teams' colours `tints` at their ends: a painted wall against the parapet behind each one's spawns. */
export const banners = (plan: Laid, ground: number, tints: readonly [Vec3, Vec3]): Brush[] =>
  tints.map((tint, side): Brush => {
    const [bx, bz] = plan.bases[side];
    const s = side ? -1 : 1;
    const [a, b] = [bz + s * (BASE_IN - WALL_T), bz + s * (BASE_IN - WALL_T - BANNER_T)];
    return {
      min: [bx - BANNER, ground, Math.min(a, b)],
      max: [bx + BANNER, ground + BANNER_H, Math.max(a, b)],
      top: TEX.PAINT,
      side: TEX.PAINT,
      tint,
      sheer: true,
      slick: true,
    };
  });
