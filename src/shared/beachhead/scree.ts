// The scree at the cliffs' foot (the user, 2026-12-22: "scree and fallen boulders at the foot"): what
// fell from the buttresses and the headlands, never in a climb's bay nor on the way to its foot, and
// low enough that no ledge is in reach from it. The boulders are solid (boxes fitted in them, as the
// beach's); the stones round them are drawn only. No DOM, no Node API.
import { STONE } from '../beach/constants';
import { box, ghost } from '../beach/boxes';
import { massed } from '../beach/rocks';
import type { Brush } from '../world';
import { gy } from './ground';

/** The fallen boulders: x, z, radius, height and seed (beach/rocks.ts blockOf()'s form). */
export const FALLEN: number[][] = [
  [82.4, 1.6, 2, 1, 421],
  [82.4, 27.4, 1.6, 0.9, 422],
  [79.4, 29.8, 2.5, 1.8, 423],
  [81.6, 33.4, 1.4, 0.8, 424],
  [82.6, 38.4, 1.9, 1, 425],
  [79.8, 43.4, 2.4, 1.7, 426],
  [83.6, 45, 1.7, 0.9, 427],
  [83, 74.6, 1.9, 1, 428],
  [79.2, 77.4, 2.5, 1.9, 429],
  [82.2, 81.4, 1.8, 0.9, 430],
  [81, 85.4, 1.3, 0.7, 431],
  [79.8, 90, 2.3, 1.6, 432],
  [82.8, 92.2, 1.7, 1, 433],
  [82.4, 117.6, 2, 1, 434],
];

/** Their boxes. */
export const SCREE: Brush[] = FALLEN.flatMap(([x, z, R, H, s]) =>
  massed(x, z, R, H, s, Infinity, gy).map(([x0, y0, z0, x1, y1, z1]) =>
    ghost(box(x0, y0, z0, x1, y1, z1, STONE)),
  ),
);
