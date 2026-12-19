import {
  BLOOD,
  BLOOD_D,
  BLOOD_HI,
  BRUISE,
  BRUISE_L,
  GREY,
  GREY_D,
  GREY_L,
  HAIR,
  HAIR_D,
  LIGHT,
  SCALP,
  SCALP_HI,
  SHADE,
  SHEEN,
  SKIN,
  SKIN_D,
  SKIN_HI,
} from './constants';
import { AMBIENT, KEY, KEY_STEPS } from './data';

// The faces' light (the user, 2026-12-19: a more realistic face, as the conquest's Krigare
// pilot): a key light from the upper left shades each surface along a ramp of its colours, dark to
// light; a rim light from behind on the right picks out the far edge.

/** The ramps, dark to light: the skin, the dead skin, the scalp, the hair, blood, a bruise. */
export const RAMPS = [
  [SKIN_D, SHADE, SKIN, LIGHT, SKIN_HI],
  [GREY_D, GREY, GREY_L],
  [SKIN_D, SCALP, SCALP_HI],
  [HAIR_D, HAIR, SHEEN],
  [BLOOD_D, BLOOD, BLOOD_HI],
  [BRUISE, BRUISE_L],
];

/** How much a surface facing (nx, ny, toward us) catches the key light, 0 to 1. */
export const lit = (nx: number, ny: number) => {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  return AMBIENT + (1 - AMBIENT) * Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]);
};

/** The colour of `ramp` for a light `l` (0 to 1): its steps split at KEY_STEPS' shares. */
export const tone = (ramp: readonly number[], l: number) => {
  const cut = KEY_STEPS[ramp.length];
  let k = 0;
  while (k < cut.length && l > cut[k]) {
    k++;
  }
  return ramp[k];
};

/** Colour c moved n steps along its ramp (n < 0 darker), or left as it is off every ramp. */
export const step = (c: number, n: number) => {
  for (const r of RAMPS) {
    const i = r.indexOf(c);
    if (i >= 0) {
      return r[Math.max(0, Math.min(r.length - 1, i + n))];
    }
  }
  return c;
};

/** A 4 by 4 ordered dither, a share of a step of light: the ramps' bands interleave at their edges
 * instead of ringing the head (the user, 2026-12-19: soften the rings). */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const grain = (x: number, y: number, share = 0.06) =>
  (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * share;
