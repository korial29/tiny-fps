// The xenomorph's head kept off its back: its long dome tipped snout down when the back of the head
// would lie along its back or under it (NAPE in data/head.ts), whatever the pose (on all fours, in
// the feast).
import { JOINT as J, axis, mul, turn } from '../rig';
import type { Pose } from '../rig';
import { NAPE } from './data/head';

/**
 * The `pose` with its head tipped snout down as far as the dome's rear would dip onto its back,
 * `feast` of the way to the feast's margin (it bites down, its chest over its prey).
 */
export const nape = (pose: Pose, feast = 0): Pose => {
  const least = NAPE[0] + (NAPE[1] - NAPE[0]) * feast;
  // How far the back of its head points out of its back (the chest's z), radians.
  const back = turn(mul(pose.rot[J.NECK], pose.rot[J.HEAD]), [0, 0, 1]);
  const under = least - Math.asin(Math.max(-1, Math.min(1, back[2])));
  if (under <= 0) {
    return pose;
  }
  const rot = pose.rot.slice();
  rot[J.HEAD] = mul(rot[J.HEAD], axis([1, 0, 0], -under));
  return { ...pose, rot };
};
