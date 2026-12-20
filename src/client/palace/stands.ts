// The stands over the east and west galleries and the Dictator's crowd on them (the main session's
// brief, 2026-12-19: crowd stands round the throne hall, static and cheap). Out of reach behind
// the hall's sheer bounding walls: drawn only. A figure is a tapered body, a head and two arms, at
// the coarsest level of the kit's solids, facing the hall; the vertex shader moves it (crowd.ts).
import { hash } from '../../shared/maths/hash';
import { BOUND_TOP, HALL } from '../../shared/palace/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { STRIDE, basis, place, segment, solid } from '../mesh';
import { box } from '../shape/solid';
import { ROW0, armMark, bodyMark } from './crowd';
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

/**
 * The kit's solids are as long as their round ends are wide: built `len` long for `len` times
 * their width, segment() stretches them to a length without stretching their ends with it.
 */
const BODY_LEN = 6.8;
const ARM_LEN = CROWD.arm / CROWD.thick;
const BODY = solid(1, BODY_LEN, [0.8, 1, 0.75], [1, 1]);
const HEAD = solid(0, 0, [1, 1]);
const ARM = solid(0, ARM_LEN, [1, 1], [1, 1]);

/** Marks the vertices of `out` from the float `from` on as the body of a figure of `seed` with its feet at `y` (crowd.ts). */
const markBody = (out: number[], from: number, seed: number, y: number) => {
  for (let i = from; i < out.length; i += STRIDE) {
    out[i + 8] = bodyMark(seed, out[i + 1] - y);
  }
};

/** Marks them as an arm of a figure of `seed`, from the shoulder `at`, on the +z side if `plus` (crowd.ts). */
const markArm = (out: number[], from: number, seed: number, at: Vec3, plus: boolean) => {
  for (let i = from; i < out.length; i += STRIDE) {
    out[i + 8] = armMark(seed, plus, at[1] - out[i + 1], out[i + 2] - at[2]);
  }
};

/**
 * One figure standing at (x, y, z), facing the side `-s` of x, in `cloth` and `skin`, `k` its size,
 * its arms hanging: the vertex shader moves it by `seed` (crowd.ts).
 */
const figure = (
  out: number[],
  [x, y, z]: Vec3,
  cloth: number[],
  skin: number[],
  k: number,
  seed: number,
) => {
  const side: Vec3 = [0, 0, 1];
  const from = out.length;
  const top = y + CROWD.shoulder * k;
  segment(out, BODY, [x, y + 0.2 * k, z], [x, top, z], side, BODY_LEN, [0.19 * k, 0.14 * k], cloth);
  place(out, HEAD, [x, y + 1.53 * k, z], basis(0, 0), [0, 0, 0], 0.12 * k, skin);
  markBody(out, from, seed, y);
  const { arm, reach, thick } = CROWD;
  for (const plus of [true, false]) {
    const at: Vec3 = [x, top, z + (plus ? reach : -reach) * k];
    const start = out.length;
    segment(out, ARM, at, [x, top - arm * k, at[2]], [1, 0, 0], ARM_LEN, thick, cloth);
    markArm(out, start, seed, at, plus);
  }
};

/** The crowd on the side `s`: a figure every CROWD.gap along each tier, some places empty. */
const crowd = (out: number[], s: number) => {
  const { z1, tiers: n, deep } = STANDS;
  for (let i = 0; i < n; i++) {
    const y = tierTop(i);
    for (let j = 0, z = ROW0; z < z1 - 0.4; j++, z += CROWD.gap) {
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
        cloth,
        skin,
        0.92 + 0.14 * h(7),
        Math.floor(h(6) * 64),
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
