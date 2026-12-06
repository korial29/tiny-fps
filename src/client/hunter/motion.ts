import { RUN_SPEED } from '../../shared/constants/core';
import { clamp } from '../../shared/maths/clamp';
import { TAU } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { JOINT as J, axis, mul, slerp } from '../rig';
import type { Pose, Quat } from '../rig';
import { HANG, LOW_READY, TRAILED, HELD, DRIFT, SWING, WHIP, PACE, SETTLE } from './data/motion';
export { HANG, LOW_READY, TRAILED, HELD, DRIFT, SWING, WHIP, PACE, SETTLE } from './data/motion';

// The Hunter's own way of carrying his arms, laid over the runner's gait (the user, 2026-11-30:
// too stiff standing and moving, the arms most of all). Standing, they hang loose and bent, each
// drifting at its own pace, instead of the fists' guard or straight down his sides. On the move
// the arm with a weapon in its hand carries it low instead of swinging as an empty one.

const [X, Y, Z] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
] as [number, number, number][];

/** How much the Hunter stands at ease (0 to 1) and how much his arms are his own (0 on a ledge, a wall, a seat). */
export type Ease = [number, number];

/** `ease` after `dt` seconds of the state `p`. */
export const settle = (ease: Ease, p: PlayerState, dt: number): Ease => {
  const own = p.mode == MODE.GROUND || p.mode == MODE.AIR || p.mode == MODE.CROUCH;
  const still = own && !!p.ground && Math.hypot(p.vx, p.vz) < 0.5;
  const to = (v: number, goal: number, rate: number) => v + (goal - v) * (1 - Math.exp(-dt * rate));
  return [to(ease[0], +still, SETTLE[+!still]), to(ease[1], +own, 10)];
};

/** An upper arm's turn from its rest on the side `s` (1 right, -1 left): out, forward, inward. */
const upper = (s: number, o: number, fw: number, inw: number): Quat =>
  mul(mul(axis(Z, s * o), axis(X, fw)), axis(Y, s * inw));

/**
 * The arm on the side `s` (1 right, -1 left) in a man's swing at the stride's phase `ph` and at
 * `speed`: its upper arm, forearm and hand. It goes against its leg: the right one is ahead as
 * the left foot lands (phase 0).
 */
export const swing = (s: number, ph: number, speed: number): [Quat, Quat, Quat] => {
  const g = clamp((speed - PACE[0]) / (PACE[1] - PACE[0]));
  const [out, mid, amp, inward, bend, more] = SWING[0].map(
    (v, i) => v + (SWING[1][i] - v) * g * g * (3 - 2 * g),
  );
  const sw = s * Math.cos(TAU * ph);
  const late = s * Math.cos(TAU * (ph - WHIP));
  return [
    upper(s, out, mid + amp * sw, inward * (0.5 + 0.5 * sw)),
    axis(X, bend + more * late),
    axis(X, 0.1),
  ];
};

/**
 * The gait's `pose` with the Hunter's arms: at ease as much as he stands (`ease`), swung as a man's
 * on the move (swing()), and the arm
 * that holds a weapon (`held`: the right one) carried low on the move. `t` is his clock (seconds)
 * and `ph` the stride's phase.
 */
export const supple = (
  pose: Pose,
  [still, own]: Ease,
  t: number,
  ph: number,
  speed: number,
  held: boolean,
): Pose => {
  if (own < 0.002) {
    return pose;
  }
  const rot = pose.rot.slice();
  const k = still * own;
  const run = (1 - still) * own * clamp(speed / RUN_SPEED);
  const go = (1 - still) * own * clamp(speed);
  for (const s of [-1, 1]) {
    const [a, f, h] = s < 0 ? [J.ARM_L, J.FOREARM_L, J.HAND_L] : [J.ARM_R, J.FOREARM_R, J.HAND_R];
    const armed = s > 0 && held;
    const [out, fwd, inward, bend] = armed ? LOW_READY : HANG[s < 0 ? 1 : 0];
    // Each arm's waves start apart, so that the two never move as one.
    const w = (i: number) => DRIFT[i][1] * Math.sin(TAU * DRIFT[i][0] * t + 1.7 * i + 1.1 * s);
    const arm = (o: number, fw: number, inw: number) => upper(s, o, fw, inw);
    if (go > 0.002) {
      const [ua, fa, ha] = swing(s, ph, speed);
      rot[a] = slerp(rot[a], ua, go);
      rot[f] = slerp(rot[f], fa, go);
      rot[h] = slerp(rot[h], ha, go);
    }
    if (k > 0.002) {
      rot[a] = slerp(rot[a], arm(out + w(0), fwd + w(1), inward + w(2)), k);
      rot[f] = slerp(rot[f], axis(X, bend + w(3) + 0.5 * w(0)), k);
      rot[h] = slerp(rot[h], axis(X, 0.15 + w(4)), k);
    }
    if (armed && run > 0.002) {
      // The weapon's weight: the arm gives up most of its swing, and bobs as each foot lands.
      const bob = Math.cos(2 * TAU * (ph - 0.12));
      rot[a] = slerp(rot[a], arm(TRAILED[0], TRAILED[1] + 0.04 * bob, TRAILED[2]), HELD * run);
      rot[f] = slerp(rot[f], axis(X, TRAILED[3] + 0.1 * bob), HELD * run);
    }
  }
  return { ...pose, rot };
};
