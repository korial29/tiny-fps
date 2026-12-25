// A blow or a ball he took, seen on his head and his chest (Runner.flinch, animate.ts), over any pose.
import { JOINT as J, axis, mul } from '../rig';
import type { Pose } from '../rig';
import { FLINCH, JOLT, thrownBack } from './data/animate';
import type { Runner } from './types';

/** The pose thrown back by the last blow on `r`. */
export const flinched = (pose: Pose, r: Runner): Pose => {
  // Hit by a fist: the head snapped back and the chest after it, springing back.
  const rot = pose.rot.slice();
  const k = thrownBack(r.flinch);
  if (r.jolt) {
    // By a pistol's ball: back or forward, and round with the shoulder it struck.
    const [back, side] = r.jolt;
    const turn = -JOLT.turn * side * back * k;
    const at = (j: number, by: number, round: number) => {
      rot[j] = mul(rot[j], mul(axis([0, 1, 0], round), axis([1, 0, 0], by * back * k)));
    };
    const { head, chest } = JOLT;
    at(J.CHEST, chest, turn);
    at(J.HEAD, head, -turn / 2);
  } else {
    rot[J.HEAD] = mul(rot[J.HEAD], axis([1, 0, 0], FLINCH[1] * k));
    rot[J.CHEST] = mul(rot[J.CHEST], axis([1, 0, 0], FLINCH[2] * k));
  }
  return { ...pose, rot };
};
