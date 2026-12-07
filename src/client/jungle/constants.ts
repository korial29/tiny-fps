// Landfall's forest (docs/BEACH.md): the line it starts at round the beach, the mark of the crash's
// fire (where it burnt: shared/beach/canopy.ts), and the shared shapes and colours of its parts.
import { FRAME, ZED } from '../../shared/beach';
import { NOSE, WEST, burn, dense, notch } from '../../shared/beach/canopy';
import { TAU } from '../../shared/physics';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';

export type Ground = (x: number, z: number) => number;

/**
 * Where the forest that is only drawn begins: a line round the beach on its three dry sides, x =
 * EDGE along the trees and BACK behind each headland's line of rocks, the corners rounded by
 * TURN, from x = WEST (shared/beach/canopy.ts) on one headland to x = WEST on the other. Nothing of it is solid: the map's
 * ghost wall is expected between the first row of palms and this line.
 */
export const [EDGE, BACK, TURN] = [FRAME.trees + 5, 70, 14];
/** The line's straight run behind a headland, a corner's arc, and its whole length. */
export const [RUN, ARC] = [EDGE - TURN - WEST, (TAU / 4) * TURN];
export const LEN = 2 * (RUN + ARC) + ZED + 2 * (BACK - TURN);

/** Scorched leaves, and charred wood. */
export const [DRY, CHAR] = [
  [0.2, 0.13, 0.06],
  [0.05, 0.045, 0.04],
];
/** The fire's mark on what stands in it: leaves and bark go brown, then black, by `burn` at each vertex. */
export const singe = (o: number[]) => {
  for (let i = 0; i < o.length; i += STRIDE) {
    const b = burn(o[i], o[i + 2], 1.3);
    if (b > 0) {
      // As light a brown as it was a green, so a dark mass of leaves stays one.
      const [k, d, g] = [Math.min(2 * b, 1), 1 - Math.max(2 * b - 1.2, 0), 4 * o[i + 7]];
      for (let m = 0; m < 3; m++) {
        const c = i + (m < 2 ? 6 + m : 9);
        o[c] = (o[c] + (DRY[m] * g - o[c]) * k) * d;
      }
    }
  }
};

/** The line at s metres along it: x, z and the way out of the beach. Its second half is the first one's mirror. */
export const edge = (s: number): number[] => {
  if (s > LEN / 2) {
    const [x, z, nx, nz] = edge(LEN - s);
    return [x, ZED - z, nx, -nz];
  }
  const [t, c] = [(s - RUN) / TURN, TURN - BACK];
  return s < RUN
    ? [WEST + s, -BACK, 0, -1]
    : s < RUN + ARC
      ? [EDGE - TURN + TURN * Math.sin(t), c - TURN * Math.cos(t), Math.sin(t), -Math.cos(t)]
      : [EDGE, c + s - RUN - ARC, 1, 0];
};

/** The point d metres behind the line at s (x, z), and how much forest there is there: none at the headland's seaward end. */
export const spot = (s: number, d: number): Vec3 => {
  const [x, z, nx, nz] = edge(s);
  const k = d + NOSE * nx * notch(z);
  return [x + nx * k, z + nz * k, dense(x)];
};

/** A model's length (-z) stood up. */
export const UP: Vec3[] = [
  [1, 0, 0],
  [0, 0, 1],
  [0, 1, 0],
];
