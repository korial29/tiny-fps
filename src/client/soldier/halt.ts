// A melee victim as the one who struck him draws him (melee/ HOLD; the user, 2026-12-22, after a
// Cyberpunk 2077 reference): his pose held still at the impact, moved only with him, then thrown
// back hard by his recoil (recoil(), from stance.ts, SMOTE's numbers). Drawn only.
import type { Vec3 } from '../mesh';
import type { PlayerState } from '../../shared/types';
import { JOINT as J, axis, mul } from '../rig';
import type { Pose } from '../rig';
import type { Runner } from './types';
import { SMOTE } from './data/animate';

/** Takes the blow the tracer has for him, if any: holds his last drawn pose from now. */
export const smite = (r: Runner, p: PlayerState, got: { way: [number, number]; hold: number }) => {
  if (!r.s) {
    return;
  }
  r.halt = { left: got.hold, way: got.way, s: r.s, at: [p.x, p.y, p.z] };
};

/** His hold `dt` seconds on: once it is over, his recoil (the flinch along its way). */
export const haltOn = (r: Runner, dt: number) => {
  const h = r.halt;
  if (r.smote) {
    r.smote.t += dt;
    r.smote = r.smote.t < SMOTE.rise + SMOTE.settle + SMOTE.lag[4] + 0.1 ? r.smote : undefined;
  }
  if (!h) {
    return;
  }
  h.left -= dt;
  if (h.left <= 0) {
    r.halt = undefined;
    r.smote = { t: 0, way: h.way };
  }
};

/**
 * How far he is thrown `t` seconds into the recoil, 0 to about 1: eased out to the peak in `rise`,
 * then a damped spring back over `settle` that overshoots forward a little, its two wobbles apart.
 */
export const recoilOf = (t: number, wobble = 1): number => {
  const { rise, settle, over, hz } = SMOTE;
  if (t <= 0) {
    return 0;
  }
  if (t < rise) {
    const u = t / rise;
    return 1 - (1 - u) * (1 - u) * (1 - u);
  }
  const u = (t - rise) / settle;
  if (u >= 1.3) {
    return 0;
  }
  const fall = Math.cos(Math.min(u, 1) * Math.PI * 0.5);
  const s = t - rise;
  const ring =
    Math.sin(Math.PI * Math.min(u, 1)) *
    (Math.sin(Math.PI * 2 * hz[0] * s) * 0.7 + Math.sin(Math.PI * 2 * hz[1] * s + 1.1) * 0.3);
  return fall * fall - over * wobble * ring * Math.exp(-2.2 * u);
};

/** The pose `p` thrown back by recoil `sm`: the head first, then neck, chest, spine and pelvis after it. */
export const recoil = (p: Pose, sm: { t: number; way: [number, number] }): Pose => {
  const [back, side] = sm.way;
  const { lag } = SMOTE;
  const rot = p.rot.slice();
  const at = (j: number, by: number, k: number, twist: number, roll: number) => {
    const q = mul(axis([0, 1, 0], -side * back * twist * k), axis([0, 0, 1], side * roll * k));
    rot[j] = mul(rot[j], mul(q, axis([1, 0, 0], by * back * k)));
  };
  // Each its own lag and wobble, a little uneven from side to side: never as one.
  at(J.HEAD, SMOTE.head, recoilOf(sm.t - lag[0], 1.1), SMOTE.twist * 0.4, SMOTE.roll);
  at(J.NECK, SMOTE.neck, recoilOf(sm.t - lag[1], 0.9), SMOTE.twist * 0.2, SMOTE.roll * 0.4);
  at(J.CHEST, SMOTE.chest, recoilOf(sm.t - lag[2], 0.8), SMOTE.twist, SMOTE.roll * 0.3);
  at(J.SPINE, SMOTE.spine, recoilOf(sm.t - lag[3], 0.6), SMOTE.twist * 0.35, 0);
  const k = recoilOf(sm.t - lag[4], 0.5);
  // The pelvis tips forward as the hips go back: the chest's lean is the trunk's, not his whole.
  rot[J.PELVIS] = mul(rot[J.PELVIS], axis([1, 0, 0], -0.06 * back * k));
  const [hx, hy, hz] = SMOTE.hips;
  const hips: Vec3 = [
    p.hips[0] + (hx + 0.012 * side) * k,
    p.hips[1] + hy * k,
    p.hips[2] + hz * back * k,
  ];
  return { ...p, rot, hips };
};

/**
 * The skeleton to draw him with: `s`, or through his hold the one held at the impact, moved with
 * him from where it was (a copy: the gaze turns its head in place after).
 */
export const halted = (r: Runner, s: NonNullable<Runner['s']>, p: PlayerState) => {
  const h = r.halt;
  if (!h) {
    return s;
  }
  const d = [p.x - h.at[0], p.y - h.at[1], p.z - h.at[2]];
  return {
    pos: h.s.pos.map(v => [v[0] + d[0], v[1] + d[1], v[2] + d[2]] as Vec3),
    rot: h.s.rot.slice(),
  };
};
