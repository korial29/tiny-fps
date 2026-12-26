// Who holds a base (the user, 2026-12-23), drawn only: one banner and one statue of its faction's
// emblem (emblem/). The banner hangs on the slab in the team's colour down the tower's face toward
// the other base (a side's where a roof hides that one). The statue stands behind the base, over the tower's deck, on a slim building of
// the city across the road, further than any leap off the roofs goes: nobody passes through it.
// Both are found from the map's brushes, so a generated Highline has them where Highline does; a
// map without such a tower (the test course) and the tactics' open maps have none.
import { TEX } from '../../shared/types';
import type { Brush, WorldDef } from '../../shared/world';
import { HIGHLINE, TEAM_TINT } from '../../shared/map';
import { banner } from '../emblem/banner';
import type { BannerAt } from '../emblem/banner';
import type { Crests } from '../emblem/crests';
import { statue } from '../emblem/statue';
import type { StatueAt } from '../emblem/statue';
import { STREET, TURF } from '../city/data';
import { skyline } from '../city/skyline';
import { area } from '../city/street';
import {
  ASIDE_STEPS,
  BEHIND,
  BEHIND_STEPS,
  COLOSSUS,
  CREST_CLOTHS,
  CREST_LAMP,
  CREST_ROOM,
  EMBLEM_UNDER,
  EPS,
  FOOT_UNDER,
  HANG,
  IN_FRONT,
  PEDESTAL,
  PEDESTAL_LEDGE,
  SLAB_FACE,
  SPANDREL_HALF,
  SPANDREL_LIGHT,
  SPANDREL_PROUD,
  STOREY,
} from './data';
import { cube } from './parts';
import { surface } from './surface';

/** Where a base's banner and statue go. */
export interface CrestAt {
  /** The slab the banner hangs on. */
  slab: Brush;
  banner: Omit<BannerAt, 'role'>;
  statue: Omit<StatueAt, 'role'>;
}

/** The roof a flag stands on. */
export const towerOf = ({ brushes }: Pick<WorldDef, 'brushes'>, [x, y, z]: readonly number[]) =>
  brushes.find(
    b =>
      Math.abs(b.max[1] - y) < EPS && b.min[0] < x && b.max[0] > x && b.min[2] < z && b.max[2] > z,
  );

/** A slab on the tower's face and the way it looks: 1 or -1 along the axis `a` (0 for x, 2 for z). */
interface Hung {
  slab: Brush;
  a: 0 | 2;
  way: number;
}

/** The highest top of `brushes` within IN_FRONT of a slab, over its span: what may hide its banner. */
const before = (brushes: Brush[], tower: Brush, { slab, a, way }: Hung) => {
  const o = 2 - a;
  const [near, far] =
    way < 0 ? [slab.min[a] - IN_FRONT, slab.min[a]] : [slab.max[a], slab.max[a] + IN_FRONT];
  return Math.max(
    -Infinity,
    ...brushes
      .filter(
        b =>
          b !== tower &&
          b !== slab &&
          b.min[a] < far - EPS &&
          b.max[a] > near + EPS &&
          b.min[o] < slab.max[o] &&
          b.max[o] > slab.min[o],
      )
      .map(b => b.max[1]),
  );
};

/**
 * The slab in the team's colour a base's banner hangs on: the one down the face of `tower` toward
 * the other base (`way`, -1 or 1 along z), or, where that one is missing or a roof as high stands
 * right in front of it, one of the sides' in clearer view. None on a tower with bare faces.
 */
const slabOf = (def: WorldDef, tower: Brush, team: number, way: number): Hung | undefined => {
  const slabs = def.brushes
    .filter(
      b => String(b.tint) === String(TEAM_TINT[team]) && b.max[1] - b.min[1] >= SLAB_FACE.high,
    )
    .flatMap(slab =>
      ([2, 0] as const).flatMap(a =>
        (a === 2 ? [way] : [-1, 1]).map((w): Hung => ({ slab, a, way: w })),
      ),
    )
    .filter(({ slab, a, way: w }) => {
      const o = 2 - a;
      return (
        slab.max[a] - slab.min[a] <= SLAB_FACE.thick &&
        slab.min[o] >= tower.min[o] &&
        slab.max[o] <= tower.max[o] &&
        Math.abs(w < 0 ? slab.max[a] - tower.min[a] : slab.min[a] - tower.max[a]) < EPS
      );
    });
  // Roofs high in front hide it, none at all in front leaves nobody to see it.
  const height = new Map(slabs.map(h => [h, before(def.brushes, tower, h)]));
  const front = slabs.find(h => h.a === 2);
  const seen = slabs
    .filter(h => height.get(h)! > h.slab.min[1])
    .sort((p, q) => height.get(p)! - height.get(q)!)[0];
  return front && (!seen || height.get(front)! < front.slab.max[1] - EMBLEM_UNDER)
    ? front
    : (seen ?? slabs[0]);
};

/**
 * How far the statues stand past the map's end and aside of their towers' middles, alike at both
 * bases: the first of the steps where neither building meets one of the city.
 */
const shift = (def: WorldDef, middles: number[]): [aside: number, behind: number] | undefined => {
  const [, , z0, z1] = area(def);
  const city = skyline(def).filter(b => b.max[1] > STREET + TURF + EPS);
  const { w, d } = PEDESTAL.at(-1)!;
  const r = CREST_ROOM + PEDESTAL_LEDGE.lip;
  for (const far of BEHIND_STEPS) {
    for (const aside of ASIDE_STEPS) {
      const near = BEHIND + far;
      const free = middles.every((m, team) => {
        const [x, z] = [m + aside, team ? z0 - near - d : z1 + near + d];
        return !city.some(
          b =>
            b.min[0] < x + w + r &&
            b.max[0] > x - w - r &&
            b.min[2] < z + d + r &&
            b.max[2] > z - d - r,
        );
      });
      if (free) {
        return [aside, near];
      }
    }
  }
  return undefined;
};

/** Where the banner and the statue of each base go, red's then blue's; none on a map without its towers. */
export const crestsAt = (def: WorldDef): CrestAt[] => {
  if (def.open) {
    return [];
  }
  const [, , z0, z1] = area(def);
  const bases = def.teams.map(({ base }, team) => {
    const way = team ? 1 : -1;
    const tower = towerOf(def, base);
    const slab = tower && slabOf(def, tower, team, way);
    return { way, tower, slab, middle: tower ? (tower.min[0] + tower.max[0]) / 2 : 0 };
  });
  const at =
    bases.every(b => b.slab) &&
    shift(
      def,
      bases.map(b => b.middle),
    );
  if (!at) {
    return [];
  }
  const [aside, near] = at;
  return bases.map(({ tower, slab, middle }, team) => {
    const { min, max } = slab!.slab;
    const { a, way: out } = slab!;
    const o = 2 - a;
    const width = Math.min(HANG.widest, HANG.share * (max[o] - min[o]));
    const top: [number, number, number] = [0, max[1] - HANG.under, 0];
    top[a] = (out < 0 ? min : max)[a] + out * HANG.off;
    top[o] = (min[o] + max[o]) / 2;
    const yaw = team ? Math.PI : 0;
    const back = near + PEDESTAL.at(-1)!.d;
    return {
      slab: slab!.slab,
      banner: {
        cloth: CREST_CLOTHS[team],
        top,
        yaw: a === 2 ? yaw : (-out * Math.PI) / 2,
        width,
        height: width * HANG.tall,
        reach: HANG.off,
        lamp: CREST_LAMP,
      },
      statue: {
        foot: [middle + aside, tower!.max[1] - FOOT_UNDER, team ? z0 - back : z1 + back],
        yaw,
        scale: COLOSSUS,
      },
    };
  });
};

/** The slim building under a statue whose foot is at (x, y, z): stepped blocks, a ledge over each, glass below with a band a storey. */
const pedestal = (out: number[], [x, y, z]: readonly number[]) => {
  const { lip, high } = PEDESTAL_LEDGE;
  const v: number[] = [];
  const block = (w: number, d: number, y0: number, y1: number, light: number, tex: number) =>
    cube(v, [x - w, y0, z - d], [x + w, y1, z + d], light, tex);
  let top = y;
  for (const { w, d, h } of PEDESTAL) {
    const low = Math.max(top - h, STREET);
    const last = h === Infinity;
    block(w + lip, d + lip, top - high, top, 1, TEX.CONCRETE);
    block(w, d, low, top - high, 1, last ? TEX.GLASS : TEX.CONCRETE);
    for (let s = Math.floor((top - 2) / STOREY) * STOREY; last && s > low; s -= STOREY) {
      const p = SPANDREL_PROUD;
      block(w + p, d + p, s - SPANDREL_HALF, s + SPANDREL_HALF, SPANDREL_LIGHT, TEX.PAINT);
    }
    top = low;
  }
  for (const c of surface(v, false)) {
    out.push(c);
  }
};

/** The vertices of the crests of `def`: a banner and a statue on its building at each base somebody holds; on the Dreadnought's yard, whose teams start in it, at the plain map's bases. */
export const crest = (def: WorldDef, crests: Crests): number[] => {
  const out: number[] = [];
  if (crests.every(([role]) => role === undefined)) {
    return out;
  }
  crestsAt(def.yard ? HIGHLINE : def).forEach((at, team) => {
    const [role] = crests[team];
    if (role !== undefined) {
      banner(out, { ...at.banner, role });
      pedestal(out, at.statue.foot);
      statue(out, { ...at.statue, role });
    }
  });
  return out;
};
