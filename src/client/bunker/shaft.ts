// The bunker's stair shaft as drawn (the user, 2026-11-29): its two walls and its steps, whose
// brushes are ghosts (shared/beach/bunker.ts), and the steps down into the computer room. Textured brushes turned red in Landfall's shader
// where the sun falls down the hatch on them; flat paint does not. Bare concrete: a grey, darker
// seams a metre apart, a dark nosing on each step.
import { BUNKER, STEP, ZED } from '../../shared/beach';
import { slab } from '../station/kit';
import type { Out } from '../station/kit';

const MID = ZED / 2;
const WALL = [0.4, 0.4, 0.38];
const SEAM = [0.25, 0.25, 0.24];
const TREAD = [0.44, 0.44, 0.42];
const NOSE = [0.22, 0.22, 0.21];

export const shaft = (o: Out) => {
  const { HATCH, STAIR, FLOOR, LOW, W, ROOF, STEPS, ROOM, DOWN } = BUNKER;
  const [dx, rise] = STEP;
  const top = ROOF - 0.05;
  for (const s of [-1, 1]) {
    // The wall's face, a hair off the ghost's, and its seams.
    const z = MID + s * W;
    const [a, b] = s > 0 ? [z - 0.005, z] : [z, z + 0.005];
    // Up to the ground's level, under the collar: no gap to the sky over it.
    slab(o, [HATCH[0], FLOOR, a], [STAIR, ROOF, b], WALL);
    const f = z - s * 0.008;
    const [c, d] = s > 0 ? [f - 0.004, f] : [f, f + 0.004];
    for (let x = HATCH[0] + 1; x < STAIR; x += 1) {
      slab(o, [x - 0.01, FLOOR, c], [x + 0.01, top, d], SEAM);
    }
    slab(o, [HATCH[0], FLOOR + 2 - 0.01, c], [STAIR, FLOOR + 2 + 0.01, d], SEAM);
  }
  // The steps: each a block to its tread, its nosing along its east edge.
  for (let k = 0; k < STEPS - 1; k++) {
    const [x0, x1, y] = [HATCH[0] + dx * k, HATCH[0] + dx * (k + 1), top - rise * (k + 1)];
    slab(o, [x0, FLOOR, MID - W + 0.002], [x1, y, MID + W - 0.002], TREAD);
    slab(o, [x1 - 0.05, y, MID - W + 0.002], [x1 + 0.001, y + 0.006, MID + W - 0.002], NOSE);
  }
  // The steps down into the computer room, the same; a yellow nosing, as the floor's edge above.
  const [n, run] = DOWN;
  for (let k = 0; k < n - 1; k++) {
    const [x0, x1] = [ROOM[0] + (run / n) * k, ROOM[0] + (run / n) * (k + 1)];
    const y = FLOOR - ((FLOOR - LOW) / n) * (k + 1);
    slab(o, [x0, LOW, MID - W + 0.002], [x1, y, MID + W - 0.002], TREAD);
    slab(
      o,
      [x1 - 0.05, y, MID - W + 0.002],
      [x1 + 0.001, y + 0.006, MID + W - 0.002],
      [0.85, 0.65, 0.1],
    );
  }
};
