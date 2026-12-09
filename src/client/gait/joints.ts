// A hand or a foot that a goal turns (reach.ts), kept within what the wrist and the ankle allow:
// the hand pivots on the top rather than bend the wrist past a man's, the foot rises onto its ball
// rather than fold the ankle past it. Read as the pose report reads them (pose/report/angles.ts).
import type { Vec3 } from '../mesh';
import { cross, dot } from '../mesh';
import { axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { inv } from '../body/constants';
import { EXTEND, FLEX, RADIAL, ULNAR } from '../body/data/wrist';
import { DORSI, SOLE_IN, SOLE_OUT } from './data/joints';
import { clamp, unit } from './maths';

const [SIN_IN, SIN_OUT] = [Math.sin(SOLE_IN), Math.sin(SOLE_OUT)];

/** The ball of the foot from the ankle, in the foot's frame (the rig's toe joint, REST[TOE]). */
export const BALL: Vec3 = [0, -0.04, -0.13];
/** The foot's long line, heel to toes, in its frame. */
const LONG: Vec3 = [0, 0, -1];

/** The turn that takes the unit `a` onto the unit `b`. */
const onto = (a: Vec3, b: Vec3): Quat => {
  const c = cross(a, b);
  const s = Math.hypot(...c);
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return s < 1e-9 ? [0, 0, 0, 1] : axis([c[0] / s, c[1] / s, c[2] / s], Math.atan2(s, d));
};

/**
 * The hand's turn in the world `hand` (side `sd`, -1 the left) brought within the wrist's bend
 * (data/wrist.ts) about the forearm's line `fore` (unit, from the wrist toward the elbow): the
 * least turn of the hand that does it. The back of the hand is its x times `sd`, the fingers its -y.
 */
export const wristIn = (hand: Quat, fore: Vec3, sd: number): Quat => {
  const [x, y, z] = turn(inv(hand), fore);
  // Toward the back of the hand (extension), toward the little finger (ulnar), seen from the hand.
  const bend = Math.atan2(sd * x, y);
  const side = sd * Math.atan2(sd * z, y);
  const [b, s] = [clamp(bend, -FLEX, EXTEND), clamp(side, -RADIAL, ULNAR)];
  if (b === bend && s === side) {
    return hand;
  }
  const want = unit([sd * Math.tan(b), 1, sd * Math.tan(sd * s)]);
  return mul(hand, onto(want, unit([x, y, z])));
};

/**
 * How far past the ankle's dorsiflexion (DORSI) the foot turned `foot` is on the shin turned
 * `shin`, radians (0 within): the toes' line (its -z, the rest's 17 degrees under it) up from the
 * shin's frame.
 */
export const dorsiOver = (foot: Quat, shin: Quat): number => dorsiPast(mul(inv(shin), foot));

/** dorsiOver() of the foot turned `L` on its shin. */
export const dorsiPast = (L: Quat): number => {
  const d = turn(L, BALL);
  const up = Math.atan2(d[1], -d[2]) - Math.atan2(BALL[1], -BALL[2]);
  return Math.max(0, up - DORSI);
};

/** The angle `v` within ±π. */
const wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));

/**
 * The foot turned `L` on its shin (side `sd`, -1 the left) brought within the ankle's tilt
 * (SOLE_IN, SOLE_OUT): the least roll of the foot about its own long line, so that the toes'
 * line, and the ankle's flexion with it, stay as they were. The sole tips with the shin's lean.
 */
export const soleIn = (L: Quat, sd: number): Quat => {
  const x = turn(L, [1, 0, 0]);
  const a = sd * x[1];
  const t = a > SIN_OUT ? SIN_OUT : a < -SIN_IN ? -SIN_IN : a;
  if (t === a) {
    return L;
  }
  // The foot's long line in the shin's frame, and its across turned a quarter about it.
  const f = turn(L, LONG);
  const b = sd * cross(f, x)[1];
  const phi = Math.atan2(b, a);
  const d = Math.acos(clamp(t / Math.hypot(a, b), -1, 1));
  // Of the two rolls that put the tilt on its bound, the smaller.
  const [g0, g1] = [wrap(phi + d), wrap(phi - d)];
  return mul(axis(f, Math.abs(g0) < Math.abs(g1) ? g0 : g1), L);
};

/**
 * The sole's rim in the foot's frame (the shoe's, about): its half width, its depth under the
 * ankle, the heel's corners and its back, the ball's corners along the foot.
 */
const RIM = [0.045, -0.06, 0.07, 0.09, -0.15];

/** How far the sole of the foot turned `foot` (world) reaches along `n` (unit) from the ankle. */
export const reachOf = (foot: Quat, n: Vec3): number => {
  const [x, y, z] = [turn(foot, [1, 0, 0]), turn(foot, [0, 1, 0]), turn(foot, [0, 0, 1])];
  const [nx, ny, nz] = [dot(x, n), dot(y, n), dot(z, n)];
  const side = RIM[0] * Math.abs(nx);
  return RIM[1] * ny + Math.max(RIM[2] * nz + side, RIM[3] * nz, RIM[4] * nz + side);
};
