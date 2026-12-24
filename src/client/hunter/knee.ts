// The Hunter's knee cap on the bent knee: a rigid plate that rides on the thigh's end, as a man's
// does, and not on the shin, whose top it stood off the thigh from (the user, 2026-12-24). No DOM.
import { ease } from '../shape/ease';
import { PARENT, slerp, turn } from '../rig';
import type { Quat } from '../rig';
import type { Vec3 } from '../mesh';
import { CAP_RIDE } from './data/legs';

/**
 * Where the cap of the knee `shin` stands and how it turns, on the Hunter's joints `pos`
 * (hunterPose()) and `rot`: between the thigh and the shin (CAP_RIDE.share), and slid in and down
 * against the skin, which draws back at the front of a bent knee. As modelled on a straight leg.
 */
export const kneeCap = (shin: number, pos: Vec3[], rot: Quat[]): [Vec3, Quat] => {
  const a = rot[PARENT[shin]],
    b = rot[shin];
  const w = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  // The sine of half the bend between the two bones.
  const bent = ease(Math.min(1, Math.sqrt(Math.max(0, 1 - w * w)) / CAP_RIDE.full));
  const q = slerp(a, b, CAP_RIDE.share);
  const d = turn(q, [0, -CAP_RIDE.down * bent, CAP_RIDE.back * bent]);
  const at = pos[shin];
  return [[at[0] + d[0], at[1] + d[1], at[2] + d[2]], q];
};
