import { BUNKER } from '../../../shared/beach';
import type { Vec3 } from '../../mesh';
import { bar } from '../../station/kit';
import type { Out } from '../../station/kit';
import {
  BROWN,
  CREAM,
  DARK,
  GREEN,
  hash,
  MID,
  ORANGE,
  OLIVE,
  PALE,
  RED,
  sl,
  SPINES,
  STEEL,
  TEAL,
  WHITE,
  WOOD,
  YELLOW,
} from './constants';
import { chair, shelves, table } from './furniture';

/** The dormitory, north of the corridor. */
export const dormitory = (o: Out) => {
  const { SIDE, FLOOR } = BUNKER;
  const [n, f] = [MID + SIDE[2], MID + SIDE[3]];
  const y = FLOOR;
  for (let k = 0; k < 4; k++) {
    const x0 = SIDE[0] + 0.4 + 2.6 * k;
    // A footlocker before each bunk, a ladder at its end, a towel over the rail.
    sl(o, [x0 + 0.5, y, f - 1.6], [x0 + 1.4, y + 0.42, f - 1.0], [GREEN, BROWN, OLIVE, TEAL][k]);
    sl(o, [x0 + 0.5, y + 0.42, f - 1.6], [x0 + 1.4, y + 0.45, f - 1.0], DARK);
    sl(o, [x0 + 0.9, y + 0.2, f - 1.62], [x0 + 1.0, y + 0.3, f - 1.6], STEEL);
    for (const z of [f - 0.95, f - 0.6]) {
      bar(o, [x0 + 2.05, y, z], [x0 + 2.05, y + 1.75, z], 0.015, STEEL);
    }
    for (let r = 1; r < 6; r++) {
      bar(o, [x0 + 2.05, y + 0.3 * r, f - 0.95], [x0 + 2.05, y + 0.3 * r, f - 0.6], 0.012, STEEL);
    }
    sl(
      o,
      [x0 + 1.96, y + 1.0, f - 0.85],
      [x0 + 2.02, y + 1.4, f - 0.55],
      [WHITE, ORANGE, TEAL, YELLOW][k],
    );
  }
  // A table and four chairs in the middle, cards and mugs on it.
  const t = [SIDE[0] + 6.5, n + 1.7, SIDE[0] + 8.1, n + 2.6];
  table(o, t, y, 0.75, PALE);
  chair(o, t[0] - 0.35, (t[1] + t[3]) / 2, y, -1, 0);
  chair(o, t[2] + 0.35, (t[1] + t[3]) / 2, y, 1, 0);
  chair(o, t[0] + 0.45, t[1] - 0.35, y, 0, -1);
  chair(o, t[2] - 0.45, t[3] + 0.35, y, 0, 1);
  for (let k = 0; k < 6; k++) {
    const [x, z] = [t[0] + 0.3 + 0.17 * k, t[1] + 0.3 + 0.12 * (k % 3)];
    sl(o, [x, y + 0.75, z], [x + 0.06, y + 0.755, z + 0.09], k % 2 ? WHITE : RED);
  }
  for (const [x, z] of [
    [t[0] + 0.2, t[3] - 0.2],
    [t[2] - 0.2, t[1] + 0.2],
  ]) {
    bar(o, [x, y + 0.75, z], [x, y + 0.85, z], 0.04, CREAM);
  }
  // A rug under it, striped.
  sl(o, [t[0] - 0.9, y, t[1] - 0.6], [t[2] + 0.9, y + 0.008, t[3] + 0.6], ORANGE);
  for (let k = 0; k < 4; k++) {
    const x = t[0] - 0.7 + 0.15 * k;
    sl(o, [x, y, t[1] - 0.5], [x + 0.07, y + 0.01, t[3] + 0.5], [BROWN, YELLOW][k % 2]);
    sl(
      o,
      [t[2] + 0.7 - 0.15 * k - 0.07, y, t[1] - 0.5],
      [t[2] + 0.7 - 0.15 * k, y + 0.01, t[3] + 0.5],
      [BROWN, YELLOW][k % 2],
    );
  }
  // A bookshelf on the west wall, full of spines of every colour.
  const west = (u: number, d: number, yy: number): Vec3 => [SIDE[0] + d, yy, u];
  shelves(
    o,
    west,
    n + 2.2,
    n + 3.8,
    y,
    1.9,
    5,
    (put, yy, k) => {
      let z = n + 2.26;
      for (let b = 0; z < n + 3.7; b++) {
        const w = 0.04 + 0.04 * hash(k, b);
        const h = 0.2 + 0.12 * hash(b, k + 9);
        if (hash(k + 3, b) > 0.1) {
          put(z, z + w, 0.05, 0.32, yy, yy + h, SPINES[Math.floor(hash(b, k) * 8)]);
        }
        z += w + 0.005;
      }
    },
    WOOD,
  );
  // A record player on a low cabinet on the east wall, its records leaning beside it.
  const x1 = SIDE[1];
  sl(o, [x1 - 0.5, y, n + 2.4], [x1, y + 0.7, n + 3.6], WOOD);
  sl(o, [x1 - 0.45, y + 0.7, n + 2.6], [x1 - 0.05, y + 0.8, n + 3.1], DARK);
  bar(o, [x1 - 0.25, y + 0.8, n + 2.85], [x1 - 0.25, y + 0.81, n + 2.85], 0.15, [0.03, 0.03, 0.03]);
  bar(o, [x1 - 0.12, y + 0.83, n + 3.0], [x1 - 0.2, y + 0.83, n + 2.8], 0.008, STEEL);
  for (let k = 0; k < 6; k++) {
    const z = n + 3.2 + 0.04 * k;
    sl(o, [x1 - 0.4, y + 0.7, z], [x1 - 0.08, y + 1.02, z + 0.02], SPINES[(k * 3) % 8]);
  }
  // Posters on the east wall and over the bunks: flat colours, a stripe of each.
  for (const [z0, c0, c1] of [
    [n + 0.6, TEAL, ORANGE],
    [n + 4.2, YELLOW, RED],
  ] as [number, number[], number[]][]) {
    sl(o, [x1 - 0.012, y + 1.2, z0], [x1, y + 2.0, z0 + 0.6], c0);
    sl(o, [x1 - 0.015, y + 1.45, z0 + 0.1], [x1 - 0.012, y + 1.7, z0 + 0.5], c1);
    sl(o, [x1 - 0.015, y + 1.3, z0 + 0.1], [x1 - 0.012, y + 1.36, z0 + 0.5], WHITE);
  }
  // Shirts and a jacket hung on pegs beside the lockers.
  for (const [k, c] of [OLIVE, ORANGE, TEAL].entries()) {
    const x = SIDE[0] + 2.6 + 0.35 * k;
    bar(o, [x, y + 1.75, n], [x, y + 1.75, n + 0.1], 0.015, STEEL);
    sl(o, [x - 0.14, y + 1.05, n + 0.05], [x + 0.14, y + 1.75, n + 0.12], c);
  }
};
