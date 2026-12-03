import { EXEC } from '../../../shared/constants/health';
import { arc, reach } from '../../body/reach';
import { inv } from '../../body/constants';
import { add, basis, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, RESTS, axis, mul, slerp, solve, turn } from '../../rig';
import type { Pose } from '../../rig';
import { EXECUTE } from './constants';
import { clamp, ease, facing, length, limb, off, wrap, X } from './helpers';

/** Ticks into the execution with `lock` ticks of it left. */
const into = (lock: number) => EXEC.TICKS - lock;

/** How far down on his knees its victim is with `lock` ticks left, 0 to 1. */
export const kneeling = (lock: number): number =>
  ease(clamp((into(lock) - EXECUTE.KNEEL[0]) / EXECUTE.KNEEL[1]));

/**
 * Where in the cut down's swing (katana.ts stroke()) the swordsman's blade is drawn with `lock`
 * ticks left and his own swing at `prog`: his thrust first (-1: his own cut, as it is), then, the
 * blade drawn out of him and back in the guard, up to the top of the cut down's wind-up (`top`),
 * held there until that cut comes down from it.
 */
export const raised = (lock: number, prog: number, top: number): number => {
  const [e, [from, over]] = [into(lock), EXECUTE.RAISE];
  return e < from
    ? -1
    : e < EXEC.CUTS[1]
      ? top * ease(clamp((e - from) / over))
      : Math.max(prog, top);
};

/**
 * The victim's `pose` before the swordsman whose feet are at `killer`, with `lock` ticks of the
 * execution left, at `t` seconds: turned to him, then down on his right knee, his left foot ahead,
 * bent over with his hands on his belly, panting, his head shaking no.
 */
export const kneel = (pose: Pose, killer: Vec3, lock: number, t = 0): Pose => {
  const [turn, k] = [clamp(into(lock) / EXECUTE.TURN), kneeling(lock)];
  const [yaw, f, r] = facing(pose.at, killer);
  const q: Pose = { ...pose, yaw: pose.yaw + wrap(yaw - pose.yaw) * turn };
  if (k <= 0) {
    return q;
  }
  const rot = (q.rot = pose.rot.slice());
  const [pant, beat] = EXECUTE.PANT;
  const heave = pant * Math.sin(2 * Math.PI * beat * t);
  const [no, shakes] = EXECUTE.NO;
  EXECUTE.BOW.forEach((a, i) => {
    rot[J.SPINE + i] = mul(rot[J.SPINE + i], axis(X, -(a + (i == 1 ? heave : 0)) * k));
  });
  rot[J.HEAD] = mul(rot[J.HEAD], axis([0, 1, 0], no * k * Math.sin(2 * Math.PI * shakes * t)));
  q.hips = [q.hips[0], q.hips[1] - (EXECUTE.LOW + 0.3 * heave) * k, q.hips[2]];
  // The left foot planted ahead, its knee up.
  const floor = q.at[1];
  let s = solve(q);
  const hipL = s.pos[J.THIGH_L];
  const step: Vec3 = [hipL[0] + f[0] * EXECUTE.STEP, floor + 0.1, hipL[2] + f[2] * EXECUTE.STEP];
  reach(q, s, J.THIGH_L, mix(s.pos[J.FOOT_L], step, k), [f[0], 1, f[2]]);
  // The right knee down on the floor, as far ahead of the hip as the thigh lets it; the shin back
  // from it, the heel up, the toes tucked under on the floor (they went through it, flat).
  s = solve(q);
  const [hip, kn, ft, toe] = [J.THIGH_R, J.SHIN_R, J.FOOT_R, J.TOE_R].map(j => s.pos[j]);
  const [thigh, shin, foot] = [length(sub(kn, hip)), length(sub(ft, kn)), length(sub(toe, ft))];
  const [knee, ankle, tip] = EXECUTE.SOLE;
  const fore = Math.sqrt(Math.max(thigh ** 2 - (hip[1] - floor - knee) ** 2, 0));
  const back = Math.sqrt(shin ** 2 - (ankle - knee) ** 2) - fore;
  const heel: Vec3 = [hip[0] - f[0] * back, floor + ankle, hip[2] - f[2] * back];
  reach(q, s, J.THIGH_R, mix(ft, heel, k), f);
  s = solve(q);
  const under = Math.sqrt(Math.max(foot ** 2 - (ankle - tip) ** 2, 0));
  const to = sub(off(s.pos[J.FOOT_R], [0, 0, 0], f, 0, under, tip - ankle), s.pos[J.FOOT_R]);
  const laid = mul(arc(unit(sub(s.pos[J.TOE_R], s.pos[J.FOOT_R])), unit(to)), s.rot[J.FOOT_R]);
  q.rot[J.FOOT_R] = slerp(q.rot[J.FOOT_R], mul(inv(s.rot[J.SHIN_R]), laid), k);
  // His hands on his belly, the elbows out.
  const pelvis = solve(q).pos[J.PELVIS];
  const [across, ahead, up] = EXECUTE.BELLY;
  for (const [side, arm] of [
    [-1, J.ARM_L],
    [1, J.ARM_R],
  ]) {
    const to = off(pelvis, r, f, side * across, ahead, up);
    limb(q, arm, to, off([0, 0, 0], r, f, side, 0.2, -0.6), k);
  }
  return q;
};

/**
 * How far the beheaded body has tipped over `t` seconds after the kill, radians: faster as it goes,
 * as a fall does, then a small bounce on the floor (SETTLE: its share, how fast it dies out, its rate).
 */
export const toppled = (t: number): number => {
  const [T, A] = EXECUTE.FALL;
  const [k, damp, w] = EXECUTE.SETTLE;
  return t < T ? A * (t / T) ** 2 : A * (1 + k * Math.exp(-damp * (t - T)) * Math.sin(w * (t - T)));
};

/** How far a beheaded body's joints go limp, toward their rest, as it tips over: the arms down along it (the user, 2026-11-17). */
const LIMP: [number, number][] = [
  [J.THIGH_L, 0.7],
  [J.SHIN_L, 0.85],
  [J.FOOT_L, 0.5],
  [J.ARM_L, 1],
  [J.FOREARM_L, 0.9],
  [J.HAND_L, 1],
  [J.ARM_R, 1],
  [J.FOREARM_R, 0.9],
  [J.HAND_R, 1],
];

/**
 * The kneeling `pose` `t` seconds after his head went: tipped onto its right side about its right
 * knee on the floor (toppled()), or about `pivot` (the xenomorph's prey, standing: his right foot),
 * going limp as it goes (the user, 2026-11-17: not stiff): the raised leg stretching out, the arms
 * falling along the body, the trunk slumping and turning a little.
 */
export const topple = (pose: Pose, t: number, pivot: number = J.SHIN_R): Pose => {
  const a = toppled(t);
  if (a <= 0) {
    return pose;
  }
  const limp = ease(clamp(t / EXECUTE.LIMP));
  const rot = pose.rot.slice();
  for (const [j, k] of LIMP) {
    rot[j] = slerp(rot[j], [0, 0, 0, 1], k * limp);
  }
  rot[J.SPINE] = mul(rot[J.SPINE], axis(X, -0.25 * limp));
  rot[J.CHEST] = mul(rot[J.CHEST], mul(axis(X, -0.15 * limp), axis([0, 1, 0], 0.2 * limp)));
  const s = solve({ ...pose, rot });
  const knee = s.pos[pivot];
  const R = axis(basis(pose.yaw, 0)[2], a);
  const Y = axis([0, 1, 0], pose.yaw);
  // The turn about the knee in the frame of the yaw, the pelvis put where it takes it.
  rot[J.PELVIS] = mul(mul(inv(Y), mul(R, Y)), rot[J.PELVIS]);
  const pelvis = add(knee, turn(R, sub(s.pos[J.PELVIS], knee)));
  const base = (pose.rest ?? RESTS[0])[0];
  const hips = turn(inv(Y), sub(pelvis, pose.at)).map((v, i) => v - base[i]) as Vec3;
  return { ...pose, rot, hips };
};
