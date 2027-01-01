// What stands along the insurgent city's streets (docs/UPRISING.md): where, and the slim boxes a body is stopped by.
// How it looks is client/revolt/street/. Metres; x east, z south.
import type { Box } from './data';

/** Lamp posts along the kerbs: x, z, the way the arm leans (yaw), whether it burns. */
export const POSTS: readonly (readonly [number, number, number, boolean])[] = [
  [-36, -16.6, -Math.PI / 2, true],
  [-36, 3.2, -Math.PI / 2, true],
  [-36.6, 18.9, -Math.PI / 2, false],
  [-26.5, -8.9, Math.PI / 2, true],
  [-27, 12.4, Math.PI / 2, true],
  [-36.6, -6.5, -Math.PI / 2, true],
  [-28.6, 25.6, 0, true],
  [-17.2, 25.5, 0, true],
  [9.2, 25.65, 0, true],
  [21.4, 25.6, 0, true],
  [33.4, 25.6, 0, true],
  // The square's, each side of the basin.
  [-6.3, 8.1, -Math.PI / 2, true],
  [3.9, 1.3, -Math.PI / 2, true],
];
/** Bare trees in their grates: x, z, height. */
export const TREES: readonly (readonly [number, number, number])[] = [
  [-36.5, -1.1, 6.4],
  [-26.3, -11.4, 6],
  [-26.3, 2.6, 6.8],
  [-36.6, 23.4, 6.2],
  [-9, 26.4, 6.5],
  [11.4, 26.5, 6],
];
export const HYDRANTS: readonly (readonly [number, number])[] = [
  [-36.1, 5],
  [-26.9, 14.1],
  [9.9, 21.3],
];
/** Bins: x, z, whether it lies on its side, whether it burns. */
export const BINS: readonly (readonly [number, number, boolean, boolean])[] = [
  [-36.3, -4, false, true],
  [-26.8, 0.1, true, false],
  [-26.4, -13.1, false, false],
  [-36.2, 14.8, true, false],
  [-3.3, 21.3, false, true],
  [-15.3, 25.8, true, false],
];
/** Wheeled skips: x, z, yaw in quarter turns. */
export const SKIPS: readonly (readonly [number, number, number])[] = [
  [-25.42, -15.4, 1],
  [-37.58, 13, 1],
];
/** Traffic lights: x, z, yaw of their face, which burns (0 red, 1 amber, 2 green), none when dead. */
export const SIGNALS: readonly (readonly [number, number, number, number?])[] = [
  [-36.6, 21, 0, 1],
  [-23.9, 21.6, Math.PI, 0],
  [-36, 0.6, 0],
  [2.9, 21.7, Math.PI, 1],
];
/** Road signs on posts: x, z, yaw, its shape, how far it leans. */
export const SIGNS: readonly (readonly [
  number,
  number,
  number,
  'stop' | 'no' | 'way' | 'kids',
  number,
])[] = [
  [-27, -5.6, Math.PI, 'no', 0.06],
  [-36.6, -8.9, Math.PI, 'way', -0.1],
  [-27, 6.5, 0, 'stop', 0.32],
  [-20, 25.5, -Math.PI / 2, 'kids', 0.05],
  [6, 25.5, Math.PI / 2, 'way', -0.16],
];

/** A square post of half width `r` up to `h`. */
const post = (x: number, z: number, r: number, h: number): Box => [
  x - r,
  x + r,
  0,
  h,
  z - r,
  z + r,
];
/** Every one of them as it stops a body: none so slim that a runner's step leaps it. */
export const PROPS: Box[] = [
  ...POSTS.map(([x, z]) => post(x, z, 0.12, 4.6)),
  ...TREES.map(([x, z]) => post(x, z, 0.13, 3.4)),
  ...HYDRANTS.map(([x, z]) => post(x, z, 0.14, 0.72)),
  ...BINS.filter(b => !b[2]).map(([x, z]) => post(x, z, 0.24, 0.85)),
  ...SKIPS.map(([x, z]): Box => [x - 0.42, x + 0.42, 0, 1.14, z - 0.66, z + 0.66]),
  ...SIGNALS.map(([x, z]) => post(x, z, 0.12, 3.4)),
  ...SIGNS.map(([x, z]) => post(x, z, 0.12, 2.1)),
  // The footbridge's legs.
  post(-27.2, 16.1, 0.16, 4.66),
  post(-36.9, 16.1, 0.16, 4.66),
];
