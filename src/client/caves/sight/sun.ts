// Where the sun's shadow map is read in the caves (day/rays.ts cvu()): down the great shaft, in the canyon and the clearing,
// and over the rock's rim. What casts elsewhere is left out of the map, and all of the rock while none of these places can be
// seen (2026-12-29: 150 000 to 350 000 vertices a frame from the nest up, for nothing in most of its galleries).
import { CAVES } from '../../../shared/caves/level';
import { HALLS, ROCK } from '../../../shared/caves/map.data';
import type { Cells } from '../../render/cells';
import { only } from '../../render/cells';
import type { Decor } from '../../render/scene';
import { OPEN, SHAFTS, SUNLIT, SUNNY } from '../day/data';
import { SUN } from './data';
import { createLook, regions } from './index';

/** A box, min then max. */
type Box = readonly number[];
const { mouth, r, foot, lean } = SHAFTS[1];
const { glade } = HALLS;
const { more, high } = SUN;
/** One side of a shaft's box, x or z: the beam from its mouth to its foot, and over the mouth 7 m about it. */
const across = (at: number, by: number): readonly [number, number] => {
  const low = at + by * (foot - 1 - mouth[1]);
  const wide = 1.3 * r + more;
  return [Math.min(low, at) - wide, Math.max(low, at) + wide];
};
const [sx, sz] = [across(mouth[0], lean[0]), across(mouth[2], lean[1])];
const [gx, gz] = glade.r.map(v => v * (SUNNY + 0.02) + more);

/** Where a point may be in the sun and a thing over it take it away: every place of cvu() with a say for the shadow map. */
export const PLACES: readonly Box[] = [
  [sx[0], SUNLIT.low, sz[0], sx[1], mouth[1] + more, sz[1]],
  [
    mouth[0] - 7 - more,
    mouth[1] - more,
    mouth[2] - 7 - more,
    mouth[0] + 7 + more,
    high,
    mouth[2] + 7 + more,
  ],
  [
    ...[OPEN.at[0] - OPEN.r[0] - more, OPEN.y - more, OPEN.at[1] - OPEN.r[1] - more],
    ...[OPEN.at[0] + OPEN.r[0] + more, high, OPEN.at[1] + OPEN.r[1] + more],
  ],
  [glade.at[0] - gx, OPEN.y - more, glade.at[1] - gz, glade.at[0] + gx, high, glade.at[1] + gz],
  [ROCK.x[0], OPEN.rim - more, ROCK.z[0], ROCK.x[1], high, ROCK.z[1]],
];

const { dir } = CAVES.sun;
/** Whether the box at `b[o]`, carried down the way the sun shines, meets `to`. */
const shades = (b: Float32Array, o: number, to: Box): boolean => {
  let [from, end] = [0, Infinity];
  for (let i = 0; i < 3; i++) {
    const [p, q] = [(b[o + i] - to[i + 3]) / dir[i], (b[o + 3 + i] - to[i]) / dir[i]];
    from = Math.max(from, Math.min(p, q));
    end = Math.min(end, Math.max(p, q));
  }
  return from <= end;
};

/** The regions of the air in a place, looked for every metre. */
const inside = ([x0, y0, z0, x1, y1, z1]: Box): number[] => {
  const on = new Set<number>();
  for (let y = y0; y <= Math.min(y1, ROCK.y[1]) + 1; y++) {
    for (let x = x0; x <= x1 + 1; x++) {
      for (let z = z0; z <= z1 + 1; z++) {
        regions().near(x, y, z, SUN.reach, on);
      }
    }
  }
  return [...on];
};

export const sunlit = (): NonNullable<Decor['sunlit']> => {
  const look = createLook(Float32Array.from(PLACES.flat()), PLACES.map(inside));
  return {
    casts: (runs: Cells) => only(runs, at => PLACES.some(p => shades(runs.box, at, p))),
    seen: (m, eye) => eye[1] >= SUNLIT.eye && look(m, eye).includes(1),
  };
};
