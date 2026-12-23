// The Hunter's hands on a bunker's gun (gait/gun.ts): his own arms, a fifth longer than the runner's
// that carries him (hunterPose()), folded so that his fists close where the runner's do. No DOM.
import { arc, reach } from '../body/reach';
import { GUN_PALM } from '../gait/data/gun';
import { kit } from '../classes/kit';
import { add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { ID } from '../render/store';
import { JOINT as J, mul, slerp, solve, turn } from '../rig';
import type { Pose, Quat } from '../rig';

/** How much further his bigger palm is from his wrist than the runner's, metres. */
const PALM_MORE = 0.015;
/** How far his fists turn with his forearms on the grips, 0 to 1. */
const FOLLOW = 0.6;
/** A forearm's way at rest. */
const REST: Vec3 = [0, -1, 0];

/** `pose` with the Hunter's fists on the gun's grips, `k` of the way (Gait.mount). */
export const manning = (pose: Pose, k: number): Pose => {
  const s = solve(pose);
  const own = { rot: s.rot.slice(), pos: kit.hunter.hunterPose(s.pos, s.rot, pose.at, pose.yaw) };
  const out = { ...pose, rot: pose.rot.slice() };
  for (const arm of [J.ARM_L, J.ARM_R]) {
    const [a, b, c] = [s.pos[arm], s.pos[arm + 1], s.pos[arm + 2]];
    // His elbow goes the way the runner's does.
    const pole = sub(b, a.map((v, i) => (v + c[i]) / 2) as Vec3);
    const held = s.rot[arm + 2];
    const palm = add(c, turn(held, [0, -GUN_PALM, 0]));
    /** The arm folded so that the fist `rot` closes there. */
    const close = (rot: Quat) => {
      own.rot[arm + 2] = rot;
      reach(out, own, arm, add(palm, turn(rot, [0, GUN_PALM + PALM_MORE, 0])), pole, true);
    };
    close(held);
    // His forearm comes in steeper: the fist goes some of the way with it on the grip, or the wrist
    // breaks sideways.
    const z = solve(out);
    const to = turn(z.rot[arm + 1], REST);
    const from = turn(s.rot[arm + 1], REST);
    close(mul(slerp(ID, arc(from, to), FOLLOW), held));
    for (const j of [arm, arm + 1, arm + 2]) {
      out.rot[j] = slerp(pose.rot[j], out.rot[j], k);
    }
  }
  return out;
};
