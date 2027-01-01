// The streets of the insurgent city (client/revolt/street/): what is painted and laid on them, and what stands
// along them, drawn. What stops a body is in shared/revolt/. Metres.
import type { Rgb } from '../kit';

/** Worn road paint. */
export const WHITE: Rgb = [0.42, 0.42, 0.4];
export const YELLOW: Rgb = [0.5, 0.32, 0.04];
/** Lines laid on the roads: [x0, x1, z0, z1, a dash's length, the gap after it, yellow]. */
export const LINES: readonly (readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  boolean?,
])[] = [
  // The avenue's middle, its two parking lanes, the south street's edges.
  [-31.56, -31.44, -19, 20.6, 2, 1.6, true],
  [-33.5, -33.42, -19, 20.6, 0.5, 0.45],
  [-29.6, -29.52, -19, 20.6, 0.5, 0.45],
  [-27.2, 27.6, 22.24, 22.32, 99, 0],
  [-27.2, 27.6, 24.78, 24.86, 99, 0],
];
/** Crossings: a road's stretch [x0, x1, z0, z1] and the axis its bars run along. */
export const CROSSINGS: readonly (readonly [number, number, number, number, 0 | 2])[] = [
  [-35.4, -27.6, 1.1, 2.5, 2],
  [-35.4, -27.6, 21, 22.4, 2],
  [-26.8, -24.8, 22.3, 24.9, 0],
  [-3.4, 3.4, 22.3, 24.9, 0],
];
/** Scorched ground: x, z, radius. */
export const SCORCHED: readonly (readonly [number, number, number])[] = [
  [-28.5, -14.2, 3.2],
  [-34.6, 20.4, 3.4],
  [-18.6, 23.1, 3],
  [-11.1, 4.3, 2.8],
  [-30.4, -5.2, 2],
  [-2.6, 24, 1.8],
  [-32.5, 15.6, 1.9],
  [6, 9, 2],
];
/** Water left along the kerbs and in the road: x, z, half length along x and z. */
export const PUDDLES: readonly (readonly [number, number, number, number])[] = [
  [-32.6, -1.2, 1.5, 2.1],
  [-27.9, 5.4, 0.45, 1.6],
  [-30.2, 12.6, 1.1, 1.7],
  [-35, -3.4, 0.5, 1.6],
  [-31, -11.6, 1.2, 1.9],
  [-33.6, 23.8, 1.5, 0.8],
  [-9.5, 23.9, 2.4, 0.7],
  [2.2, 23.2, 1.9, 0.6],
  [-26, -0.6, 0.6, 1.2],
  [0.6, 26.9, 1.6, 0.9],
  [-36.7, 4.4, 0.7, 1],
];
/** Manholes and drains: x, z, and whether it is a kerb's drain. */
export const IRON: readonly (readonly [number, number, boolean?])[] = [
  [-32.3, 5.9],
  [-30.8, -9.8],
  [-30.6, 18.6],
  [-12.9, 23.6],
  [9.6, 23.6],
  [-35.3, -1.6, true],
  [-27.7, 10.9, true],
  [-35.3, 16.8, true],
  [-27.7, -11.6, true],
  [-2, 4, false],
  [-38.8, 2.6],
];

/** Lamp posts along the kerbs: x, z, the way the arm leans (yaw), whether it burns. */
export const POSTS: readonly (readonly [number, number, number, boolean])[] = [
  [-36, -16.6, -Math.PI / 2, true],
  [-36, 3.2, -Math.PI / 2, true],
  [-36, 18.9, -Math.PI / 2, false],
  [-27, -8.9, Math.PI / 2, true],
  [-27, 12.4, Math.PI / 2, true],
  [-16.2, 25.5, 0, true],
  [9.2, 25.5, 0, true],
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
  [-4.6, 21.7],
];
/** Bins: x, z, whether it lies on its side, whether it burns. */
export const BINS: readonly (readonly [number, number, boolean, boolean])[] = [
  [-36.3, -4, false, true],
  [-26.8, 0.1, true, false],
  [-26.7, -9.9, false, false],
  [-36.2, 14.8, true, false],
  [-3.3, 21.3, false, true],
  [-15.3, 25.8, true, false],
];
/** Wheeled skips and refuse sacks heaped by the kerbs: x, z, yaw. */
export const SKIPS: readonly (readonly [number, number, number])[] = [
  [-26.2, -15.4, 0.3],
  [-37, 12.9, 1.5],
];
export const SACKS: readonly (readonly [number, number, number])[] = [
  [-26.1, -14, 5],
  [-37.2, 9.9, 7],
  [-37.3, -5.4, 5],
  [-25.7, 11.4, 4],
  [-15.9, 20.6, 6],
  [13.2, 20.4, 4],
];
/** Traffic lights: x, z, yaw of their face, which burns (0 red, 1 amber, 2 green), none when dead. */
export const SIGNALS: readonly (readonly [number, number, number, number?])[] = [
  [-36, 21, 0, 1],
  [-26.9, 21.6, Math.PI, 0],
  [-36, 0.6, 0],
  [3.9, 21.7, Math.PI, 1],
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
  [-36, -8.9, Math.PI, 'way', -0.1],
  [-27, 7.1, 0, 'stop', 0.32],
  [-20.6, 25.5, -Math.PI / 2, 'kids', 0.05],
  [6, 25.5, Math.PI / 2, 'way', -0.16],
];
/** Cables slung over the streets, between two fronts: from, to, their sag; a lantern hung mid way when true. */
export const CABLES: readonly {
  a: readonly [number, number, number];
  b: readonly [number, number, number];
  sag: number;
  lamp?: true;
}[] = [
  { a: [-38, 5.3, 12], b: [-25, 5.1, 14.6], sag: 0.6 },
  { a: [-38, 5.3, -6], b: [-25, 5.1, -4], sag: 0.7, lamp: true },
  { a: [-38, 5.3, -17], b: [-25, 4.7, -13], sag: 0.8 },
  { a: [-44, 9, 3], b: [-25, 5.1, 0], sag: 1.1 },
  { a: [-44, 9.5, 8], b: [-25, 5.1, 19], sag: 1.3 },
  { a: [-14, 4, 14], b: [-12, 5.1, 0.6], sag: 0.6 },
];

/** Fires: x, y, z, how tall the smoke, its radius at the foot and the top, its flames' size. */
export const FIRES: readonly (readonly [number, number, number, number, number, number, number])[] =
  [
    [-28.5, 0.9, -15, 13, 0.5, 2.1, 0.62],
    [-34.6, 0.9, 21.2, 12, 0.5, 1.9, 0.5],
    [-18.6, 0.8, 23.1, 11, 0.45, 1.8, 0.5],
    [-11.1, 0.8, 3.4, 10, 0.4, 1.6, 0.45],
    [-36.3, 0.95, -4, 3.2, 0.2, 0.6, 0.3],
    [-3.3, 0.95, 21.3, 3, 0.2, 0.6, 0.3],
    [-32.4, 0.2, 15.6, 6, 0.35, 1.1, 0.5],
    [6, 1.1, 9, 7, 0.35, 1.2, 0.45],
    // Up on the towers' burning storeys.
    [-43.6, 21, -11, 26, 1.2, 5.5, 1.3],
    [-43.6, 25, -6, 22, 1, 5, 1.1],
    [0.5, 37, -6.2, 30, 1, 5, 1.1],
    [-14, 29, -40.5, 22, 1, 4.5, 1.1],
  ];
