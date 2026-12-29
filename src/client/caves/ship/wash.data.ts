// What the ship blows off the clearing as it goes, in numbers (wash.ts). Metres and seconds.
import type { Vec3 } from '../../mesh';

/** How many at most are blown off the ground a second, at full power and with the ship down: veils of dust, blades of grass and leaves. */
export const BLOWN = { dust: 74, grass: 120 } as const;
/** From when, till when; the height of the ship at which a third of its wind is left. */
export const WIND = { from: 0.35, till: 4.2, high: 6.5 } as const;
/** Where from round its middle, least and more: under its engines and out. */
export const FROM = [1.6, 3.6] as const;
/** How fast the air is spent, a second: out along the ground, then up as it curls. */
export const SPENT = 2.1;
export const CURL = { up: 2.1, after: 0.25 } as const;
/**
 * The dust: veils of fine grains drawn out by the wind (thin, no edge, no disc). Not the
 * smoke's layer (-3): the pixel mode draws that solid from a fifth of opacity on, its grey rounded to half an octave
 * (pixel/bands.ts SMOKE_DOOR), so each puff was a white disc with a hard edge however thin it was.
 * How long a veil lasts, its size as it leaves the ground and what it swells by, its height for its width, its turns as it
 * rolls (rad/s), its grains; how wide a grain is and how many seconds of its way it is long, and its least width for
 * each metre from the eye: about a pixel of the art.
 */
export const DUST = {
  lasts: [0.9, 0.9],
  r: 0.5,
  swells: 1.5,
  flat: 0.72,
  rolls: 2.4,
  clear: [3, 8],
  grains: 40,
  wide: 0.04,
  trail: 0.034,
  least: 0.0075,
} as const;
/** The grains' colours: pale earth, well under white. */
export const EARTHS: readonly Vec3[] = [
  [0.6, 0.51, 0.33],
  [0.52, 0.43, 0.27],
  [0.68, 0.58, 0.39],
  [0.45, 0.37, 0.22],
];
/** The grass: how long it flies, its length, how high it is thrown (m/s), its turns a second; one in `leaf` is a leaf. */
export const GRASS = {
  lasts: [0.9, 1.1],
  long: [0.24, 0.28],
  up: [1.2, 3.4],
  spins: 2.6,
  leaf: 9,
} as const;
export const GREENS: readonly Vec3[] = [
  [0.42, 0.62, 0.1],
  [0.13, 0.27, 0.05],
  [0.62, 0.6, 0.2],
];
/** Nothing of it is drawn nearer his eyes than the first, all of it from the second on: one grain over the lens hides the ship. */
export const CLEAR = [2.5, 6.5] as const;
