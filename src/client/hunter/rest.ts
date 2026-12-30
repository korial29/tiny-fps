import { add } from '../mesh';
import type { Vec3 } from '../mesh';

import { JOINT as J, rest, solve, turn } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { WRIST_LIFT, WRIST_UP, stature } from './constants';
import { wristBlades, wristEnds } from '../katana/wrist';

/**
 * The Hunter's own rest skeleton in model space: the rig's joints on his 1.2 m stature, the arms
 * where the sculpted sleeves hang (wider than the rig's) and the neck under the lowered mask.
 * Rest rotations are the identity, so a joint's rest frame is this point alone.
 */
export const HUNTER_REST: Vec3[] = (() => {
  const bind = solve(rest()).pos;
  const at: Vec3[] = bind.map(([x, y, z]) => [x * stature * 0.9, y * stature, z * stature * 0.92]);
  for (const side of [-1, 1]) {
    const [arm, fore, hand, thigh, shin, foot, toe] =
      side < 0
        ? [J.ARM_L, J.FOREARM_L, J.HAND_L, J.THIGH_L, J.SHIN_L, J.FOOT_L, J.TOE_L]
        : [J.ARM_R, J.FOREARM_R, J.HAND_R, J.THIGH_R, J.SHIN_R, J.FOOT_R, J.TOE_R];
    // The shoulder ring, the elbow over the bracer's top and the bracer's lower rim.
    at[arm] = [side * 0.28, 1.629, -0.016];
    at[fore] = [side * 0.37, 1.36, 0];
    at[hand] = [side * 0.392 * stature * 0.9, 0.884 * stature, 0];
    at[thigh] = [side * 0.14, 1.1, 0];
    at[shin] = [side * 0.178, 0.59, 0];
    at[foot] = [side * 0.178, 0.072, 0];
    at[toe] = [side * 0.178, 0.024, -0.144];
  }
  at[J.NECK] = [0, 1.7, 0];
  at[J.HEAD] = [0, 1.8, 0];
  return at;
})();

/** Model-space cut trail on the same scaled mount as the baked blades. */
export const hunterWristEnds = () =>
  wristEnds([0, 0, 0], [0, 0, 0, 1]).map(
    ([x, y, z]) =>
      [
        (0.392 + WRIST_LIFT + x * 0.86) * stature * 0.9,
        (0.884 + WRIST_UP + y * 0.86) * stature,
        z * 0.86 * stature * 0.92,
      ] as Vec3,
  );

/**
 * His blades slid `long` times as far out as in a fight: farther for a glory kill (glory/steel.ts), over
 * those his arm is sculpted with (model/arms.ts bladeMount()); in, in their place, for the wrist laser: on his own joints `pos` (hunterPose()).
 */
export const slideBlades = (out: Out, pos: Vec3[], rot: Quat[], lod: number, long: number) => {
  const [q, [x, y, z]] = [rot[J.FOREARM_R], HUNTER_REST[J.FOREARM_R]];
  const mount: Vec3 = [
    (0.392 + WRIST_LIFT) * stature * 0.9 - x,
    (0.884 + WRIST_UP) * stature - y,
    -z,
  ];
  const size: Vec3 = [0.86 * stature * 0.9, 0.86 * stature, 0.86 * stature * 0.92];
  const at = add(pos[J.FOREARM_R], turn(q, mount));
  wristBlades(out, at, q, lod, (long - 0.08) / 0.92, undefined, size);
};
