// What of a runner's body wears his player's colour in deathmatch (the user, 2026-12-03): painted
// armour, a few pieces a class. The marine's plates and the astronaut's, the ninja's breastplate,
// the Hunter's shoulder plates and chest armour (hunter/paint.ts), the xeno's sting (its tail).
import { ROLE } from '../../shared/kit';
import { REGION } from '../skin/head';
import { isFfa, isNeutral } from '../survival/look';

export interface Livery {
  /** The armour's plates: their own colour when absent (the astronaut's white). */
  plate?: number[];
  /** The details on the astronaut's plates. */
  accent: number[];
  /** Only the ninja's breastplate takes `plate`. */
  breast: boolean;
  /** The Hunter's painted armour. */
  hunter?: number[];
  /** The ideograms on the ninja's mask. */
  sign: number[];
  /** A xeno's stumps: its team's colour glows there. */
  stump: number[];
}

const [LIGHT, DARK] = [
  [0.85, 0.86, 0.88],
  [0.07, 0.07, 0.08],
];
/** How bright a colour is to the eye, from which the details on it go dark. */
const BRIGHT = 0.62;
/** A xeno's flesh where it is cut. */
const FLESH = [0.12, 0.13, 0.1];

/** Military dark khaki: the cloth and the plates of a runner whose colour is the neutral white. */
export const KHAKI = [0.19, 0.205, 0.125];

/** The jacket of the khaki uniform worn without armour: lighter, near black in the shade otherwise (the user, 2026-12-29). */
export const KHAKI_JACKET = [0.43, 0.44, 0.29];

/** Lightens the jacket of a khaki uniform (`cloth`, clothOf()) in the palette `colors`; the trousers stay. */
export const lighten = (colors: number[][], cloth: number[]): void => {
  if (cloth === KHAKI) {
    colors[REGION.JACKET] = KHAKI_JACKET;
    colors[REGION.TRIM] = KHAKI_JACKET.map(v => v * 0.5);
    colors[REGION.STRIPE] = KHAKI_JACKET;
  }
};

/** The neutral white: the humans' in survival, one player's in deathmatch (NEUTRAL_COLOR). */
const isWhite = (color: number[]): boolean => color.every(v => v === 1);

/**
 * What a runner of the class `role` wears for `color`: no uniform is white, it is dark khaki (the
 * user, 2026-12-29). His name and the HUD keep the white. The ninja stays black and the Hunter in
 * his own metal (liveryOf()); a xeno wears no cloth.
 */
export const clothOf = (color: number[], role: number | undefined): number[] =>
  isWhite(color) && role !== ROLE.NINJA && role !== ROLE.HUNTER && role !== ROLE.XENO
    ? KHAKI
    : color;

/** Where a runner of the class `role` wears `color`, on a map of space suits with `helmets`. */
export const liveryOf = (color: number[], role: number | undefined, helmets: boolean): Livery => {
  const team = { accent: color, breast: false, sign: color, stump: color };
  if (role === ROLE.NINJA && isNeutral() && isWhite(color)) {
    // No white on the ninja's armour where there are no team colours: he stays black (the user, 2026-12-26).
    return { ...team, plate: color, accent: DARK, sign: DARK };
  }
  if (!isFfa()) {
    return { ...team, plate: helmets ? undefined : color };
  }
  const bright = 0.3 * color[0] + 0.59 * color[1] + 0.11 * color[2] > BRIGHT;
  return {
    plate: color,
    accent: helmets ? (bright ? DARK : LIGHT) : color,
    breast: role === ROLE.NINJA,
    // Never white: his plates' bare metal then (the user, 2026-12-29).
    hunter: role === ROLE.HUNTER && !isWhite(color) ? color : undefined,
    sign: LIGHT,
    stump: FLESH,
  };
};
