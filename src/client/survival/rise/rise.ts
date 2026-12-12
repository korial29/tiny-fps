// The zombie's rise from the body it took (shared/survival/crawler/zombie.ts, the user 2026-12-12,
// round 5): the same body lies where the man fell and gets up. The client blends the body as it
// was last drawn lying (`corpse`) into the zombie's own pose by the rise's progress. The phases
// (RISE_PHASES: still, convulsions, up) are the sculptor's to animate over this. No DOM.
import { TICK_HZ } from '../../../shared/constants/core';
import { RISE_STEP } from '../../../shared/protocol/constants';
import { RISE } from '../../../shared/survival/crawler/data';
import { inv } from '../../body/constants';
import { add, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { RESTS, axis, mul, slerp, turn } from '../../rig';
import type { Pose } from '../../rig';
import { ease } from '../../shape/ease';
import { LAID_HIPS, LAID_TILT } from './data';

const TICKS = RISE * TICK_HZ;

/**
 * The rise's progress, 0 lying to 1 up, from `rise` (PlayerState.rise: ticks left, sent rounded up
 * to RISE_STEP) and the last frame's `was`: on at the clock's pace between two snapshots, never
 * behind what the snapshot says nor past where its rounding allows.
 */
export const riseOn = (was: number | undefined, rise: number, dt: number): number => {
  const k = 1 - rise / TICKS;
  return was === undefined ? k : Math.min(Math.max(was + dt / RISE, k), k + RISE_STEP / TICKS, 1);
};

/** The pose `p` told from the feet `at` facing `yaw` instead of its own: the same body in the world. */
export const reframe = (p: Pose, at: Vec3, yaw: number): Pose => {
  const r0 = (p.rest ?? RESTS[0])[0];
  const [from, to] = [axis([0, 1, 0], p.yaw), inv(axis([0, 1, 0], yaw))];
  const pelvis = add(p.at, turn(from, add(p.hips, r0)));
  const rot = p.rot.slice();
  rot[0] = mul(to, mul(from, p.rot[0]));
  return { ...p, at, yaw, hips: sub(turn(to, sub(pelvis, at)), r0), rot };
};

/** The standing pose `p` laid on its back on the floor: the body when none was drawn lying. */
export const laid = (p: Pose): Pose => {
  const r0 = (p.rest ?? RESTS[0])[0];
  const rot = p.rot.slice();
  rot[0] = mul(axis([1, 0, 0], LAID_TILT), p.rot[0]);
  return { ...p, hips: [p.hips[0], LAID_HIPS - r0[1], p.hips[2]], rot };
};

/** The zombie's `pose` risen by `k` (0 to 1) from the body lying as `corpse` was last drawn. */
export const riseFrom = (corpse: Pose | undefined, pose: Pose, k: number): Pose => {
  const from = corpse ? reframe(corpse, pose.at, pose.yaw) : laid(pose);
  const w = ease(Math.min(Math.max(k, 0), 1));
  return {
    ...pose,
    hips: from.hips.map((v, i) => v + (pose.hips[i] - v) * w) as Vec3,
    rot: pose.rot.map((q, j) => slerp(from.rot[j] ?? q, q, w)),
  };
};
