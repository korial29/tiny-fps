// The stands over the east and west galleries and the Dictator's crowd on them (the main session's
// brief, 2026-12-19: crowd stands round the throne hall, static and cheap). Out of reach behind
// the hall's sheer bounding walls: drawn only. A figure is a tapered body, a head and, one in three,
// an arm raised, at the coarsest level of the kit's solids, facing the hall.
import { hash } from '../../shared/maths/hash';
import { BOUND_TOP, HALL } from '../../shared/palace/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { basis, place, segment, solid } from '../mesh';
import { box } from '../shape/solid';
import { C, CLOTHES, CROWD, SKINS, STANDS } from './data';
import { texLevel, texWall } from '../shape/textured';

/** The top of tier `i`, 0 the lowest. */
export const tierTop = (i: number) => BOUND_TOP + STANDS.rise * (i + 1);

/** The inner edge of tier `i` (east; west is its mirror). */
const tierX = (i: number) => HALL.half + 1 + STANDS.deep * i;

/** The stands' tiers on the side `s` (1 east, -1 west): tops, risers, ends and the back wall. */
const tiers = (out: number[], s: number, light: number, band: number) => {
  const { z0, z1, tiers: n, deep, back } = STANDS;
  const inward: Vec3 = [-s, 0, 0];
  for (let i = 0; i < n; i++) {
    const [xa, xb] = [s * tierX(i), s * (tierX(i) + deep)];
    const top = tierTop(i);
    const below = i ? tierTop(i - 1) : BOUND_TOP;
    texLevel(out, Math.min(xa, xb), z0, Math.max(xa, xb), z1, top, TEX.CONCRETE, light);
    texWall(out, [xa, z0], [xa, z1], below, top, inward, TEX.CONCRETE, light);
    // The tier's ends, down to the palace's foot.
    texWall(out, [xa, z0], [xb, z0], -1, top, [0, 0, -1], TEX.METAL, light);
    texWall(out, [xa, z1], [xb, z1], -1, top, [0, 0, 1], TEX.METAL, light);
  }
  const xe = s * tierX(n);
  const crown = tierTop(n - 1) + back;
  // The back wall, its face toward the hall and its outer face down to the foot.
  texWall(out, [xe, z0], [xe, z1], tierTop(n - 1), crown, inward, TEX.METAL, light);
  texWall(out, [xe + s, z0], [xe + s, z1], -1, crown, [s, 0, 0], TEX.METAL, light);
  texLevel(out, Math.min(xe, xe + s), z0, Math.max(xe, xe + s), z1, crown, TEX.METAL, light);
  texWall(out, [xe, z0], [xe + s, z0], -1, crown, [0, 0, -1], TEX.METAL, light);
  texWall(out, [xe, z1], [xe + s, z1], -1, crown, [0, 0, 1], TEX.METAL, light);
  // A red band, the Dictator's colour, along the back wall over the crowd.
  texWall(
    out,
    [xe - s * 0.02, z0],
    [xe - s * 0.02, z1],
    crown - 1.5,
    crown - 0.7,
    inward,
    TEX.PAINT,
    band,
  );
};

/** The gold rail along the front of the stands, on the bounding wall's top, and its posts. */
const rail = (out: number[], s: number) => {
  const { z0, z1 } = STANDS;
  const x = s * (HALL.half + 0.6);
  const top = BOUND_TOP + 1;
  box(out, [x - 0.05, top - 0.08, z0], [x + 0.05, top, z1], C.gold);
  for (let z = z0; z <= z1; z += 3) {
    box(out, [x - 0.04, BOUND_TOP, z - 0.04], [x + 0.04, top, z + 0.04], C.iron);
  }
};

const BODY = solid(1, 1, [0.8, 1, 0.75], [1, 1]);
const HEAD = solid(0, 0, [1, 1]);
const ARM = solid(0, 1, [1, 1], [1, 1]);

/** One figure standing at (x, y, z), facing the side `-s` of x, in `cloth` and `skin`, an arm up with `cheer`. */
const figure = (
  out: number[],
  [x, y, z]: Vec3,
  s: number,
  cloth: number[],
  skin: number[],
  cheer: boolean,
  k: number,
) => {
  const side: Vec3 = [0, 0, 1];
  segment(out, BODY, [x, y + 0.05, z], [x, y + 1.42 * k, z], side, 1, [0.24 * k, 0.17 * k], cloth);
  place(out, HEAD, [x, y + 1.58 * k, z], basis(0, 0), [0, 0, 0], 0.12 * k, skin);
  if (cheer) {
    const hand: Vec3 = [x - s * 0.1, y + 2.05 * k, z + 0.18];
    segment(out, ARM, [x, y + 1.3 * k, z + 0.18], hand, [1, 0, 0], 1, 0.05 * k, cloth);
  }
};

/** The crowd on the side `s`: a figure every CROWD.gap along each tier, some places empty. */
const crowd = (out: number[], s: number) => {
  const { z0, z1, tiers: n, deep } = STANDS;
  for (let i = 0; i < n; i++) {
    const y = tierTop(i);
    for (let j = 0, z = z0 + 0.6; z < z1 - 0.4; j++, z += CROWD.gap) {
      const h = (k: number) => hash(i * 7 + (s > 0 ? 0 : 3), j, k);
      if (h(1) < CROWD.empty) {
        continue;
      }
      const x = s * (tierX(i) + deep * (0.45 + 0.2 * h(2)));
      const cloth = CLOTHES[Math.floor(h(3) * CLOTHES.length)];
      const skin = SKINS[Math.floor(h(4) * SKINS.length)];
      figure(
        out,
        [x, y, z + 0.2 * (h(5) - 0.5)],
        s,
        cloth,
        skin,
        h(6) < CROWD.cheer,
        0.92 + 0.14 * h(7),
      );
    }
  }
};

/** Both stands and their crowd into `out`: textured tiers lit as `light`, the red band as `band`. */
export const stands = (out: number[], light: number, band: number) => {
  for (const s of [1, -1]) {
    tiers(out, s, light, band);
    rail(out, s);
    crowd(out, s);
  }
};
