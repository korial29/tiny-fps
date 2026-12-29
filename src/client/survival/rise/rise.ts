// The zombie's rise from the body it took (shared/survival/crawler/zombie.ts, the user 2026-12-12,
// round 5): the same body lies where the man fell and gets up. Its progress, the body as it was last
// drawn lying told from the zombie's place, and its hands; its pose through the phases is
// phases.ts, in the weapons' chunk. No DOM.
import { TICK_HZ } from '../../../shared/constants/core';
import { RISE_STEP } from '../../../shared/protocol/constants';
import { RISE, RISE_PHASES } from '../../../shared/survival/crawler/data';
import { kit } from '../../classes/kit';
import { add, mix, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { RESTS, axis, mul, slerp, turn } from '../../rig';
import type { Pose } from '../../rig';
import { ease } from '../../shape/ease';
import { LAID_HIPS, LAID_TILT, LEAD, PRESSED, PRESS_CURL, TWITCH } from './data';

const TICKS = RISE * TICK_HZ;
const [STILL, SHAKE, UP] = RISE_PHASES;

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
  const [from, to] = [axis([0, 1, 0], p.yaw), kit.poses.inv(axis([0, 1, 0], yaw))];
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

/** The standing pose `p` on its way down to laid(), `u` from 0 to 1, faster and faster. */
export const falling = (p: Pose, u: number): Pose => {
  const down = laid(p);
  const k = u * u;
  const rot = p.rot.slice();
  rot[0] = slerp(p.rot[0], down.rot[0], k);
  return { ...p, hips: mix(p.hips, down.hips, k), rot };
};

/** Seconds into the rise at its share `k`. */
const into = (k: number) => k * RISE;

/** The length of a rising zombie's talons, 0 to 1, grown over the fits (hand() and the Hunter's pieces scale them: nothing is built for it). */
export const talonsAt = (k: number | undefined): number =>
  k === undefined ? 1 : ease((into(k) - STILL) / SHAKE);

/**
 * The fingers' curl of hand `i` (0 left, 1 right) at the rise's share `k`, for `c`: a twitch of the
 * right one's as it lies, clenching and spreading in the fits, flat on the floor as it pushes up.
 */
export const twitching = (c: number, i: number, k: number): number => {
  const t = into(k);
  if (t < STILL) {
    const u = (t - TWITCH.at) / TWITCH.over;
    return i && u > 0 && u < 1 ? c + TWITCH.curl * Math.sin(Math.PI * u) : c;
  }
  const up = STILL + SHAKE - LEAD;
  if (t < up) {
    // Three steps only: each is a hand built.
    return 0.35 + 0.25 * Math.round(Math.sin(17 * t + 2 * i));
  }
  const u = (t - up) / (UP + LEAD);
  return u < PRESSED[0] ? PRESS_CURL : c;
};
