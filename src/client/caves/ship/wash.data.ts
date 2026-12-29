// What the ship blows off the clearing as it goes, in numbers (wash.ts). Metres and seconds.
import type { Vec3 } from '../../mesh';

/** How many at most are blown off the ground a second, at full power and with the ship down: dust, blades of grass and leaves. */
export const BLOWN = { dust: 120, grass: 230 } as const;
/** From when, till when; the height of the ship at which a third of its wind is left. */
export const WIND = { from: 0.35, till: 4.2, high: 6.5 } as const;
/** Where from round its middle, least and more: under its engines and out. */
export const FROM = [1.6, 3.6] as const;
/** How fast the air is spent, a second: out along the ground, then up as it curls. */
export const SPENT = 2.1;
export const CURL = { up: 1.7, after: 0.25 } as const;
/**
 * The dust: how long it lasts, its size as it leaves the ground and what it swells by, its thickness, and what the
 * smoke's grey and its blue are multiplied by (render's layer -3 has only these two): pale earth.
 */
export const DUST = {
  lasts: [0.8, 0.7],
  r: 0.42,
  swells: 1.5,
  thick: 1.15,
  tint: [2.1, 1.65],
} as const;
/** The grass: how long it flies, its length, how high it is thrown (m/s), its turns a second; one in `leaf` is a leaf. */
export const GRASS = {
  lasts: [0.9, 1.1],
  long: [0.24, 0.28],
  up: [1.2, 3.4],
  spins: 2.6,
  leaf: 5,
} as const;
export const GREENS: readonly Vec3[] = [
  [0.42, 0.62, 0.1],
  [0.13, 0.27, 0.05],
  [0.62, 0.6, 0.2],
];
/** Nothing of it is drawn nearer his eyes than the first, all of it from the second on: one puff over the lens hides the ship. */
export const CLEAR = [2.5, 6.5] as const;
