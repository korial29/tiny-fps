// The own right arm with the Hunter's wrist laser in use: up in the view, the forearm along the shot.
import { frame } from '../../gait/maths';
import { across, along, reach } from '../../body/reach';
import { add, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, mul, slerp, solve } from '../../rig';
import type { Pose } from '../../rig';
import { ID } from '../../store';
import { inv } from '../../body/constants';

/** The right wrist then (view space: right, up, forward), and where the back of the forearm faces. */
const WRIST: Vec3 = [0.19, -0.2, 0.44];
const BACK: Vec3 = [0.9, 0.4, 0];
/** Seconds the arm takes to come up, or go down. */
const RAISE = 0.2;

/** How far up the arm is, `k`, moved toward up (`out`) or down by `dt` seconds. */
export const raise = (k: number, out: boolean, dt: number): number =>
  Math.min(1, Math.max(0, k + ((out ? 1 : -1) * dt) / RAISE));

/**
 * Turns the right arm of `q` (`s` solved) `w` of the way to aiming the laser at `target` (view
 * space). `turn` takes a view space direction to the world.
 */
export const aimArm = (
  q: Pose,
  s: ReturnType<typeof solve>,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  target: Vec3,
  w: number,
) => {
  const was = q.rot.slice();
  const to = add(eye, turn(WRIST));
  const ahead = unit(turn(sub(target, WRIST)));
  // The elbow a forearm's length back from the wrist along the shot: the arm bends toward it.
  const elbow = along(to, ahead, -Math.hypot(...sub(s.pos[J.HAND_R], s.pos[J.FOREARM_R])));
  const middle = s.pos[J.ARM_R].map((v, i) => (v + to[i]) / 2) as Vec3;
  reach(q, s, J.ARM_R, to, unit(sub(elbow, middle)));
  const solved = solve(q);
  const fore = unit(sub(solved.pos[J.HAND_R], solved.pos[J.FOREARM_R]));
  q.rot[J.FOREARM_R] = mul(inv(solved.rot[J.ARM_R]), frame(unit(across(turn(BACK), fore)), fore));
  q.rot[J.HAND_R] = ID;
  for (const j of [J.ARM_R, J.FOREARM_R, J.HAND_R]) {
    q.rot[j] = slerp(was[j], q.rot[j], w);
  }
};
