import { BUNKER } from '../../../shared/beach';
import type { Vec3 } from '../../mesh';
import { bar } from '../../station/kit';
import type { Out } from '../../station/kit';
import {
  BROWN,
  DARK,
  GREEN,
  hash,
  MID,
  OLIVE,
  PALE,
  RED,
  sl,
  STEEL,
  WHITE,
  WOOD,
  YELLOW,
} from './constants';
import { chair, shelves, table } from './furniture';

/** The armoury, south of the corridor. */
export const armoury = (o: Out) => {
  const { SIDE, FLOOR } = BUNKER;
  const [n, f] = [MID - SIDE[2], MID - SIDE[3]];
  const y = FLOOR;
  const x1 = SIDE[1];
  // A workbench on the east wall: its top, a vise, tools laid on it, and a pegboard of tools.
  const [za, zb] = [f + 0.4, f + 3.2];
  table(o, [x1 - 0.75, za, x1, zb], y, 0.9, WOOD);
  sl(o, [x1 - 0.7, y + 0.2, za + 0.05], [x1 - 0.05, y + 0.23, zb - 0.05], WOOD);
  sl(o, [x1 - 0.7, y + 0.9, za + 0.2], [x1 - 0.5, y + 1.05, za + 0.45], STEEL);
  bar(o, [x1 - 0.8, y + 0.97, za + 0.32], [x1 - 0.5, y + 0.97, za + 0.32], 0.012, STEEL);
  sl(o, [x1 - 0.5, y + 0.9, za + 1.0], [x1 - 0.2, y + 0.94, za + 1.08], RED);
  sl(o, [x1 - 0.45, y + 0.9, za + 1.4], [x1 - 0.4, y + 0.93, za + 1.75], STEEL);
  sl(o, [x1 - 0.03, y + 1.1, za + 0.1], [x1, y + 2.1, zb - 0.1], PALE);
  for (let i = 0; i < 14; i++) {
    for (let j = 0; j < 5; j++) {
      const [z, yy] = [za + 0.2 + 0.18 * i, y + 1.2 + 0.2 * j];
      sl(o, [x1 - 0.033, yy, z], [x1 - 0.03, yy + 0.015, z + 0.015], BROWN);
    }
  }
  for (let k = 0; k < 9; k++) {
    const z = za + 0.3 + 0.28 * k;
    const h = 0.2 + 0.15 * hash(k, 4);
    const c = [RED, STEEL, YELLOW, DARK][k % 4];
    sl(o, [x1 - 0.06, y + 1.85 - h, z], [x1 - 0.035, y + 1.85, z + 0.03], c);
    sl(o, [x1 - 0.06, y + 1.85 - h - 0.05, z - 0.03], [x1 - 0.035, y + 1.85 - h, z + 0.06], STEEL);
  }
  // Steel shelves of ammunition cans on the west wall.
  const west = (u: number, d: number, yy: number): Vec3 => [SIDE[0] + d, yy, u];
  shelves(o, west, f + 1.2, f + 3.6, y, 1.9, 4, (put, yy, k) => {
    for (let b = 0; b < 7; b++) {
      if (hash(b, k + 2) < 0.15) {
        continue;
      }
      const z = f + 1.28 + 0.32 * b;
      put(z, z + 0.27, 0.06, 0.34, yy, yy + 0.2, GREEN);
      put(z + 0.1, z + 0.17, 0.06, 0.34, yy + 0.2, yy + 0.23, DARK);
      put(z + 0.05, z + 0.22, 0.34, 0.341, yy + 0.08, yy + 0.12, YELLOW);
    }
  });
  // A cleaning table in the middle, a rifle laid on it in pieces, a stool by it.
  const t = [SIDE[0] + 4.8, f + 2.2, SIDE[0] + 6.6, f + 3.0];
  table(o, t, y, 0.8, OLIVE);
  sl(o, [t[0] + 0.2, y + 0.8, t[1] + 0.3], [t[0] + 1.2, y + 0.84, t[1] + 0.36], DARK);
  sl(o, [t[0] + 1.2, y + 0.8, t[1] + 0.28], [t[0] + 1.5, y + 0.87, t[1] + 0.4], BROWN);
  sl(o, [t[0] + 0.4, y + 0.8, t[1] + 0.55], [t[0] + 0.7, y + 0.83, t[1] + 0.62], DARK);
  sl(o, [t[0] + 1.0, y + 0.8, t[1] + 0.55], [t[0] + 1.3, y + 0.81, t[1] + 0.7], WHITE);
  chair(o, (t[0] + t[2]) / 2, t[3] + 0.4, y, 0, 1, OLIVE);
  // A target pinned on the corridor's wall, its rings.
  const tx = SIDE[0] + 3.2;
  for (const [k, c] of [WHITE, DARK, WHITE, RED].entries()) {
    const r = 0.3 - 0.07 * k;
    sl(o, [tx - r, y + 1.5 - r, n - 0.012 - 0.002 * k], [tx + r, y + 1.5 + r, n], c);
  }
  // Helmets on a shelf over the racks' end: a row of olive domes, a box each.
  for (let k = 0; k < 5; k++) {
    const x = SIDE[0] + 0.7 + 0.4 * k;
    sl(o, [x, y + 2.0, f], [x + 0.36, y + 2.03, f + 0.35], STEEL);
    sl(o, [x + 0.04, y + 2.03, f + 0.04], [x + 0.32, y + 2.17, f + 0.31], OLIVE);
    sl(o, [x + 0.08, y + 2.17, f + 0.08], [x + 0.28, y + 2.21, f + 0.27], OLIVE);
  }
  // A stencilled stripe along the floor: keep clear of the racks.
  sl(o, [SIDE[0] + 0.5, y, f + 0.75], [x1 - 1.0, y + 0.006, f + 0.82], YELLOW);
};
