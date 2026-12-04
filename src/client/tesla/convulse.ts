// The convulsion of a runner the Tesla gun shocks. Only drawn: the bolt deals no stun.
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul } from '../rig';
import type { Pose } from '../rig';
import { JERK } from './constants';

/** A beat that never repeats, in [-1, 1], at the time `t`: spasms that come in bursts. */
const spasm = (t: number) => {
  const w = t * JERK.rate * 2 * Math.PI;
  return Math.sin(w) * (0.55 + 0.45 * Math.sin(w * 0.23 + 1)) * 0.75 + 0.25 * Math.sin(w * 1.73);
};

/**
 * `pose` jerking at the time `t`, `k` hard (0 to 1): the back arched and the head thrown back, the
 * spasm running up from the hips to the arms and the head, the knees giving.
 */
export const convulse = (pose: Pose, t: number, k: number): Pose => {
  const rot = pose.rot.slice();
  const bend = (j: number, ax: Vec3, a: number) => (rot[j] = mul(rot[j], axis(ax, a * k)));
  const [hips, chest, arms, head] = [0, 0.02, 0.035, 0.05].map(late => spasm(t - late));
  bend(J.SPINE, [1, 0, 0], JERK.spine * (0.5 + hips));
  bend(J.SPINE, [0, 0, 1], JERK.spine * spasm(t * 0.7 + 3));
  bend(J.CHEST, [1, 0, 0], JERK.chest * (0.6 + 0.8 * chest));
  bend(J.CHEST, [0, 1, 0], JERK.chest * spasm(t * 0.8 + 5));
  bend(J.HEAD, [1, 0, 0], JERK.head * (0.7 + 0.8 * head));
  bend(J.HEAD, [0, 0, 1], JERK.head * 0.6 * spasm(t * 0.9 + 7));
  for (const [arm, fore, side] of [
    [J.ARM_L, J.FOREARM_L, -1],
    [J.ARM_R, J.FOREARM_R, 1],
  ]) {
    bend(arm, [0, 0, 1], side * JERK.arm * (1 + arms));
    bend(fore, [1, 0, 0], JERK.arm * (1.5 + spasm(t + side)));
  }
  // Both knees give a little, the feet flat and on the spot: the hips come down by as much.
  const give = JERK.knee * (0.6 + 0.4 * hips) * k;
  for (const [thigh, shin, foot] of [
    [J.THIGH_L, J.SHIN_L, J.FOOT_L],
    [J.THIGH_R, J.SHIN_R, J.FOOT_R],
  ]) {
    rot[thigh] = mul(rot[thigh], axis([1, 0, 0], give));
    rot[shin] = mul(rot[shin], axis([1, 0, 0], -2 * give));
    rot[foot] = mul(rot[foot], axis([1, 0, 0], give));
  }
  const [x, y, z] = pose.hips;
  return { ...pose, rot, hips: [x, y - 0.87 * (1 - Math.cos(give)), z] };
};
