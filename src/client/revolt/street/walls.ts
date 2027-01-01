// What the revolt left on the walls of the city's north and east (west.ts has the shopping street's): drawings,
// cloths, and rows of bills, so that no long wall is bare.
import { frontOf } from '../shops/frame';
import { LOW } from '../shops/data';
import type { Front } from '../shops/data';
import { dice } from '../kit';
import type { Rgb, Site } from '../kit';
import { graffiti, hung, poster } from './marks';
import type { MARKS } from './marks';

const SPRAY: Rgb = [0.55, 0.05, 0.05];
const CREAM: Rgb = [0.44, 0.4, 0.32];
const AMBER: Rgb = [0.5, 0.2, 0.03];
const RED: Rgb = [0.38, 0.03, 0.03];
const BLACK: Rgb = [0.02, 0.02, 0.022];
const [NORTH, SOUTH, WEST, EAST] = [
  [2, -1],
  [2, 1],
  [0, -1],
  [0, 1],
] as const;
type Mark = keyof typeof MARKS;

/** A house (LOW), its side, along, up, how large. */
const DRAWN: readonly (readonly [number, Front['face'], number, number, number, Mark, Rgb])[] = [
  [4, NORTH, -14.6, 1.8, 0.85, 'fist', SPRAY],
  [4, NORTH, -19.6, 1.6, 0.7, 'crown', CREAM],
  [4, EAST, -14.4, 1.8, 0.8, 'flame', AMBER],
  [11, SOUTH, -18.9, 1.7, 0.6, 'eye', CREAM],
  [13, NORTH, 15.2, 1.8, 0.85, 'crown', SPRAY],
  [13, SOUTH, 15, 1.7, 0.75, 'fist', CREAM],
  [13, EAST, 9.6, 1.7, 0.6, 'flame', AMBER],
  [14, SOUTH, 15.2, 1.9, 0.95, 'fist', SPRAY],
  [14, NORTH, 15, 1.8, 0.8, 'eye', CREAM],
  [14, EAST, -9.4, 1.8, 0.9, 'crown', CREAM],
  [14, WEST, -6.4, 1.8, 0.8, 'eye', SPRAY],
  [15, EAST, -34, 1.8, 0.8, 'eye', CREAM],
  [16, WEST, -35, 1.8, 0.85, 'fist', SPRAY],
  [17, WEST, -5, 1.6, 0.8, 'flame', AMBER],
  [18, WEST, 17.2, 1.6, 0.8, 'fist', SPRAY],
];
/** From, to, and the height of a row of bills. */
const BILLS: readonly (readonly [number, Front['face'], number, number, number])[] = [
  [4, NORTH, -18.4, -15.8, 1.6],
  [4, NORTH, -24, -21, 1.5],
  [2, NORTH, -24, -19.6, 1.6],
  [2, SOUTH, -19.6, -13, 1.7],
  [5, NORTH, -13, -9.4, 1.6],
  [5, NORTH, -6.6, -4, 1.5],
  [7, NORTH, 4.2, 9, 1.6],
  [8, NORTH, 18, 22.5, 1.6],
  [13, NORTH, 12.6, 14, 1.6],
  [13, SOUTH, 16.2, 18, 1.6],
  [14, SOUTH, 12.7, 14, 1.5],
  [14, EAST, -12.1, -10.6, 1.6],
  [14, EAST, -7.9, -6.4, 1.6],
  [14, NORTH, 16.4, 18, 1.5],
  [15, EAST, -32.8, -31.4, 1.6],
  [16, WEST, -33.6, -31.5, 1.6],
];
const CLOTHS: readonly (readonly [
  number,
  Front['face'],
  number,
  number,
  number,
  number,
  Rgb,
  Mark,
])[] = [
  [11, SOUTH, -19.2, 5, 1.7, 1.9, RED, 'fist'],
  [14, WEST, -6.4, 5.6, 2, 2.6, RED, 'flame'],
  [14, EAST, -9.4, 5.6, 1.9, 2.4, BLACK, 'fist'],
  [12, SOUTH, 23.1, 5.4, 2.2, 1.7, BLACK, 'eye'],
  [16, WEST, -37, 5.2, 1.6, 2.3, RED, 'crown'],
];

export const walls = (on: (x: number, z: number) => Site) => {
  const place = (n: number, face: Front['face'], a: number) => {
    const to = frontOf({ box: LOW[n].box, face, bays: [] });
    const [x, , z] = to([a, 0, 0.5]);
    // A hollow house's front stands a hair over its box.
    const skin = LOW[n].open ? 0.012 : 0;
    return [on(x, z), (p: Parameters<typeof to>[0]) => to([p[0], p[1], p[2] + skin])] as const;
  };
  DRAWN.forEach(([n, face, a, y, r, mark, rgb], i) => {
    const [s, to] = place(n, face, a);
    graffiti(s, to, mark, a, y, r, rgb, i * 5 + 11);
  });
  const d = dice(404);
  for (const [n, face, a, b, y] of BILLS) {
    for (let x = a + 0.35; x < b - 0.2; x += d(0.62, 0.86)) {
      const [s, to] = place(n, face, x);
      if (d() > 0.16) {
        poster(s, to, x, y + d(-0.08, 0.1), Math.round(x * 31 + n));
      }
    }
  }
  CLOTHS.forEach(([n, face, a, top, w, h, rgb, mark], i) => {
    const [s, to] = place(n, face, a);
    hung(s, to, a, top, w, h, rgb, mark, i + 40);
  });
};
