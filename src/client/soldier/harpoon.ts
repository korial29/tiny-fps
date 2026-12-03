import { RUN_SPEED } from '../../shared/constants/core';
import { TAU, eyeHeight } from '../../shared/physics';
import { inv } from '../body/constants';
import { reach } from '../body/reach';
import { frame } from '../gait/maths';
import { hunterPose } from '../hunter/animation';
import { add, basis, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, PARENT, axis, mul, solve } from '../rig';
import type { Pose } from '../rig';
import { lifted } from './animate';
import { ease } from './carry';
import type { Runner } from './types';

// The Hunter's harpoon in both hands (the user, 2026-11-30: a two-handed weapon is held and moves
// as the marine's long gun, not as a pistol at the end of one arm). The hold is found on his own
// bones (hunterPose()), which are longer and wider than the runner's that carry them.

/**
 * The harpoon at the ready: its grip from the chest joint (to his right, up, ahead, metres) by the
 * right hip, and the way it points, across the body and down.
 */
export const PORT = { grip: [0.2, -0.3, 0.1] as Vec3, way: [-0.55, -0.25, 0.8] as Vec3 };
/** Aimed: its grip from the eye, and it points at the shot. */
export const LEVEL: Vec3 = [0.16, -0.3, 0.2];
/** The left hand on its body: how far ahead of the grip and under its axis, and the palm's middle from the wrist (metres). */
export const FORE = [0.42, -0.07, 0.12];
/** How far the chest turns to the right behind it, the left shoulder toward its front (radians). */
export const BLADED = 0.35;
/**
 * It moves with him. Standing, its point wanders on two slow waves (hertz, radians: to the side,
 * up). Running, it swings to the side with the stride and the grip pumps ahead and back (radians,
 * metres); in a sprint its point drops (radians).
 */
export const SWAY = { idle: [0.11, 0.06, 0.17, 0.04], run: [0.14, 0.05], sprint: 0.3 };

/** `v` in the frame `[right, up, ahead]`. */
const within = ([r, u, f]: Vec3[], v: number[]): Vec3 =>
  [0, 1, 2].map(i => r[i] * v[0] + u[i] * v[1] + f[i] * v[2]) as Vec3;

/**
 * The pose `from` with the Hunter's harpoon in both hands: at the ready across his body, levelled
 * at his shot as much as he aims (r.aim), the right hand on its grip and the left under its body.
 */
export const shafted = (from: Pose, r: Runner): Pose => {
  const { p } = r;
  const speed = Math.hypot(p.vx, p.vz);
  const run = ease(speed / RUN_SPEED);
  const sprint = ease((speed - RUN_SPEED - 0.5) / 1.5) * (1 - r.aim);
  const ph = r.gait.phase;
  const flat = basis(p.yaw, 0);
  const rot = from.rot.slice();
  let q: Pose = { ...from, rot };
  // The chest bladed behind it, the head left on his look.
  const neck = solve(q).rot[J.NECK];
  for (const [j, k] of [
    [J.SPINE, 0.4],
    [J.CHEST, 0.6],
  ]) {
    const up = solve(q).rot[PARENT[j]];
    rot[j] = mul(inv(up), mul(axis([0, 1, 0], -k * BLADED), mul(up, rot[j])));
  }
  rot[J.NECK] = mul(inv(solve(q).rot[J.CHEST]), neck);
  /** His own joints under the runner's turns. */
  const own = (pose: Pose) => {
    const s = solve(pose);
    return { rot: s.rot, pos: hunterPose(s.pos, s.rot, pose.at, pose.yaw) };
  };
  let s = own(q);
  // At the ready: from the chest, so that it rides the trunk's bob and breath.
  const [i0, i1, i2, i3] = SWAY.idle;
  const side =
    (1 - run) * i1 * Math.sin(TAU * i0 * r.t) + run * SWAY.run[0] * Math.cos(TAU * (ph - 0.08));
  const up = (1 - run) * i3 * Math.sin(TAU * i2 * r.t + 1) - SWAY.sprint * sprint;
  const pump = run * SWAY.run[1] * Math.cos(TAU * ph);
  const carry = basis(p.yaw + side, up);
  const ready = add(
    s.pos[J.CHEST],
    within(flat, [PORT.grip[0], PORT.grip[1], PORT.grip[2] + pump]),
  );
  const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
  const level = add(eye, within(basis(p.yaw, p.pitch), LEVEL));
  const k = r.aim;
  const grip = ready.map((v, i) => v + (level[i] - v) * k) as Vec3;
  const at = within(carry, PORT.way);
  const to = unit(sub(r.focus, level));
  const way = unit(at.map((v, i) => v + (to[i] - v) * k) as Vec3);
  // Its right and up as near his as they can be, across the way it points.
  const right = unit(sub(flat[0], way.map(v => v * dot(flat[0], way)) as Vec3));
  const top = unit(
    sub(
      sub(flat[1], way.map(v => v * dot(flat[1], way)) as Vec3),
      right.map(v => v * dot(flat[1], right)) as Vec3,
    ),
  );
  q = lifted(q, s, [grip, [right, top, way]], 1);
  s = own(q);
  // The left hand under its body, the palm up against it and the fingers across it, from his
  // left: both hands stay on it as he runs. The elbow down and out.
  const fore = [0, 1, 2].map(i => grip[i] + way[i] * FORE[0] - top[i] * FORE[1]) as Vec3;
  const across = unit([0, 1, 2].map(i => right[i] + 0.35 * way[i]) as Vec3);
  const wrist = fore.map((v, i) => v - FORE[2] * across[i]) as Vec3;
  reach(q, s, J.ARM_L, wrist, within(flat, [-0.6, -1, -0.2]));
  q.rot[J.HAND_L] = mul(inv(solve(q).rot[J.FOREARM_L]), frame(top, across));
  return q;
};
