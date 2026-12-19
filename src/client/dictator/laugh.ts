// The Dictator's laugh on his throne (phase 1, the user's brief 2026-12-19: seated, laughing at the
// fighters; head back, shoulders shaking, a hand on the armrest; amplified 2026-12-19, the right hand
// slapping the armrest). A looping pose over the gait's:
// the pelvis on the cushion and reclined, the feet forward and flat, the right hand on its armrest
// and the left on his thigh (two-bone reach, body/reach.ts); then bursts of laughter on a loop of
// LAUGH.period seconds, each thrown in with a little overshoot and dying into a chuckle, the
// joints staggered from the pelvis up to the head, a breath under all of it.
import { reach } from '../body/reach';
import { inv } from '../body/constants';
import type { Vec3 } from '../mesh';
import { IDENTITY, JOINT as J, axis, mul, solve, turn } from '../rig';
import type { Pose, Quat } from '../rig';
import { back, span } from '../shape/ease';
import { LAUGH } from './data';

const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];

/** How hard he laughs `t` seconds into the loop, 0 to a little over 1: a burst, then a chuckle that dies. */
export const burst = (t: number) => {
  const L = LAUGH;
  const u = ((t % L.period) + L.period) % L.period;
  const rise = back(u / 0.35, 6);
  return u < L.burst
    ? rise * (1 - 0.55 * span(u, 0.5, L.burst))
    : 0.45 * (1 - span(u, L.burst, L.period)) ** 1.5;
};

/** The pose `pose` (the gait's, his place and yaw) seated and laughing at the time `t` (seconds). */
export const laughing = (pose: Pose, t: number): Pose => {
  const L = LAUGH;
  const [e0, e1, e2, e3] = L.lag.map(d => burst(t - d));
  const shake = (d: number) => Math.sin(2 * Math.PI * L.rate * (t - d));
  const breath = L.breath * Math.sin((2 * Math.PI * t) / 3.4);
  const rot: Quat[] = pose.rot.map(() => [...IDENTITY] as Quat);
  const q: Pose = { ...pose, hips: [...L.hips] as Vec3, rot };
  const yaw = axis(Y, pose.yaw);
  rot[J.PELVIS] = axis(X, L.recline + 0.25 * L.shake * e0 * shake(0));
  rot[J.SPINE] = axis(X, L.spine + L.arch[0] * e1 + breath);
  rot[J.CHEST] = axis(X, L.chest + L.arch[1] * e1 + L.shake * e1 * shake(L.lag[1]) + breath);
  // The head back with the burst, past it and back; a little turn and roll of its own.
  const nod = L.throw * e3 + 0.3 * L.shake * e3 * shake(L.lag[3]);
  rot[J.NECK] = mul(axis(Y, 0.06 * Math.sin(0.7 * t)), axis(X, L.neck + 0.4 * nod));
  rot[J.HEAD] = mul(axis(Z, 0.04 * Math.sin(0.45 * t + 1)), axis(X, L.head + 0.6 * nod));
  // The shoulders up as he laughs, shaking with it.
  const lift = L.lift * e2 * (0.6 + 0.4 * shake(L.lag[2]));
  rot[J.CLAVICLE_R] = axis(Z, lift);
  rot[J.CLAVICLE_L] = axis(Z, -lift);
  for (const [j, s] of [
    [J.THIGH_R, 1],
    [J.THIGH_L, -1],
  ]) {
    rot[j] = mul(axis(Z, s * L.spread), axis(X, L.hip));
    rot[j + 1] = axis(X, -1.1);
  }
  rot[J.ARM_R] = mul(axis(Z, 0.35), axis(X, 0.3));
  rot[J.FOREARM_R] = axis(X, 1.3);
  rot[J.ARM_L] = mul(axis(Z, -0.25), axis(X, 0.4));
  rot[J.FOREARM_L] = axis(X, 1.3);
  /** A point of his frame (x right, y up from his feet, z back) in the world. */
  const at = (p: number[]): Vec3 => {
    const w = turn(yaw, p as Vec3);
    return [pose.at[0] + w[0], pose.at[1] + w[1], pose.at[2] + w[2]];
  };
  let s = solve(q);
  const [fx, fy, fz] = L.feet;
  reach(q, s, J.THIGH_R, at([fx, fy, fz]), turn(yaw, [0.2, 0.3, -1]), true);
  reach(q, s, J.THIGH_L, at([-fx, fy, fz]), turn(yaw, [-0.2, 0.3, -1]), true);
  s = solve(q);
  // The left hand rises a little off his thigh with the laugh.
  const left = [L.left[0], L.left[1] + 0.02 * e2 * (1 + shake(L.lag[2])), L.left[2]];
  // The right hand slaps the armrest in time: up off it and down hard (|sin|'s cusp is the blow).
  const slap = L.slap * e2 * Math.abs(Math.sin(Math.PI * L.slaps * t));
  const right = [L.right[0], L.right[1] + slap, L.right[2] - 0.5 * slap];
  reach(q, s, J.ARM_R, at(right), turn(yaw, L.rightPole as Vec3));
  reach(q, s, J.ARM_L, at(left), turn(yaw, L.leftPole as Vec3));
  rot[J.FOREARM_R] = mul(rot[J.FOREARM_R], axis(Y, -L.pronate));
  rot[J.FOREARM_L] = mul(rot[J.FOREARM_L], axis(Y, L.pronate));
  s = solve(q);
  // The feet flat on the floor, the hands flat, palms down, the fingers ahead.
  for (const [foot, shin] of [
    [J.FOOT_R, J.SHIN_R],
    [J.FOOT_L, J.SHIN_L],
  ]) {
    rot[foot] = mul(inv(s.rot[shin]), yaw);
    rot[foot + 1] = [...IDENTITY] as Quat;
  }
  rot[J.HAND_R] = mul(inv(s.rot[J.FOREARM_R]), mul(yaw, mul(axis(Z, Math.PI / 2), axis(X, 1.45))));
  rot[J.HAND_L] = mul(inv(s.rot[J.FOREARM_L]), mul(yaw, mul(axis(Z, -Math.PI / 2), axis(X, 1.45))));
  return q;
};
