// Seraphfall's limbs, red's (docs/SERAPH.md): the two long bones that hold the wing's feathers, the
// arm on the head's side of the lanes and the spar on the tail's. Each is walked along its top, over
// short boxes a few centimetres apart in height: one smooth bone is drawn over them (client/seraph/limb.ts).
import type { Brush } from '../world';
import { mine, piece } from './boxes';
import type { Vec3 } from './constants';
import { PERCH, WING } from './frame';

/** How far either side of a limb's middle its boxes go. */
export const LIMB_HALF = 0.8;

/** The middle of a limb's top, from the body out: the arm's shoulder, elbow, wrist and hand; the spar's two ends. */
export const ARM: Vec3[] = [
  [63, 15, WING.root - 0.5],
  [75, 13.8, 131],
  [78, 12.8, 160],
  [66.5, 12, WING.tip - 0.5],
];
export const SPAR: Vec3[] = [
  [PERCH.x[0] - 0.8, 9.3, 113],
  [PERCH.x[0] - 0.8, 10.8, 172],
];

/** A limb's boxes, `cuts` of them from each point to the next: no step of more than 0.6 m sideways nor 0.2 m up. */
const limb = (path: Vec3[], cuts: number[]): Brush[] =>
  cuts.flatMap((n, k) => {
    const [a, b] = [path[k], path[k + 1]];
    return Array.from({ length: n }, (_, i): Brush => {
      const at = (d: number, t: number) => a[d] + ((b[d] - a[d]) * t) / n;
      const [x, top] = [at(0, i + 0.5), at(1, i + 0.5)];
      // No chain holds on it: the ninja's would cross the lanes by it.
      return {
        ...piece(
          mine,
          'limb',
          x - LIMB_HALF,
          top - 1,
          at(2, i),
          x + LIMB_HALF,
          top,
          at(2, i + 1),
          'z',
        ),
        slick: true,
      };
    });
  });

export const ARM_BOXES = limb(ARM, [20, 5, 19]);
export const SPAR_BOXES = limb(SPAR, [10]);

export const limbs = (): Brush[] => [...ARM_BOXES, ...SPAR_BOXES];
