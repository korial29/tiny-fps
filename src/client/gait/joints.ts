// A hand or a foot that a goal turns (reach.ts), kept within what the wrist and the ankle allow:
// the hand pivots on the top rather than bend the wrist past a man's, the foot rises onto its ball
// rather than fold the ankle past it. Read as the pose report reads them (pose/report/angles.ts).
import type { Vec3 } from '../mesh';
import { cross } from '../mesh';
import { axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { inv } from '../body/constants';
import { EXTEND, FLEX, RADIAL, ULNAR } from '../body/data/wrist';
import { DORSI } from './data/joints';
import { clamp, unit } from './maths';

/** The ball of the foot from the ankle, in the foot's frame (the rig's toe joint, REST[TOE]). */
export const BALL: Vec3 = [0, -0.04, -0.13];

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
export const dorsiOver = (foot: Quat, shin: Quat): number => {
  const d = turn(mul(inv(shin), foot), BALL);
  const up = Math.atan2(d[1], -d[2]) - Math.atan2(BALL[1], -BALL[2]);
  return Math.max(0, up - DORSI);
};
