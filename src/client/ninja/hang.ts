// Where the ninja's shoulder pads stand on a solved pose: bent from the collarbone to the arm as the
// marine's bells (armor/bell/), hung as HANG says.
import type { Bend } from '../armor/bell/bend';
import { hungAt } from '../armor/bell/pose';
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import { HANG, HERS } from './data/pads';

/** Her pads' size against his. */
export const SMALL = 0.9;

/** The pad on the shoulder `side` (1 the right) in the pose `s`: its place, its trunk's turn and its bend. */
export const padAt = (
  s: { pos: Vec3[]; rot: Quat[] },
  side: number,
  build: number,
): { t: Vec3; q: Quat; e: Bend } => {
  const hung = hungAt(s, side, build, HANG, build ? SMALL : 1);
  if (build) {
    hung.e.lag[1] += HERS;
  }
  return hung;
};
