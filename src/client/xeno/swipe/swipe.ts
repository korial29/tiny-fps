// The xeno's claw swipe in the third person (data.ts): a feral slash laid over the prowl's
// pose, and the play head both views share. Visual only: the swing's ticks (PUNCHES' CLAW) and its
// strike stay the host's.
import { clawing, swingOf } from '../../../shared/blade';
import { TAILS } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';
import type { PlayerState } from '../../../shared/types';
import { channel, sample } from '../../clip/clip';
import { SIDE, armOf, bare } from '../../gait/fists';
import { JOINT as J, axis, mul, slerp, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { add, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { arc, reach } from '../../body/reach';
import { PAW, SPREAD, SWIPE, SWIPE_END, TWIST } from './data';

/**
 * A swipe's play head: seconds since its swing started (Infinity when none ever did) and its side
 * (SIDE); and the swipe before it, still settling as the next starts while FIRE is held (`was`,
 * `wasSide`), played out under it so that its arm does not snap back.
 */
export interface Swiping {
  t: number;
  side: number;
  was: number;
  wasSide: number;
}

export const createSwiping = (): Swiping => ({ t: Infinity, side: 1, was: Infinity, wasSide: 1 });

/**
 * Where the claw swing `p` is in is on the clip, seconds, by its ticks; -1 when it is in none. A
 * charge (`charge`, not `heavy`) keeps it at the top of the wind-up (CLAW's `hold`); a charged release
 * (`heavy`, CLAW_HEAVY's ticks) goes on from there to the clip's strike on its own, then to its end.
 */
export const clawAt = (p: PlayerState): number => {
  if (!p.swing || p.down || !bare(p) || !clawing(p)) {
    return -1;
  }
  const { ticks, strike, hold } = TAILS[p.cut!];
  if (!p.heavy) {
    return (ticks - p.swing) / TICK_HZ;
  }
  const h = swingOf(p, TAILS);
  const e = h.ticks - p.swing;
  const at =
    e < h.strike
      ? hold + ((strike - hold) * e) / h.strike
      : strike + ((ticks - strike) * (e - h.strike)) / (h.ticks - h.strike);
  return at / TICK_HZ;
};

/**
 * Moves the play head on by the frame's `dt`: smooth between the host's ticks, never more than one
 * tick ahead of them nor behind, and from the start again at each new swing.
 */
export const swipeOn = (s: Swiping, p: PlayerState, dt: number) => {
  const at = clawAt(p);
  s.was += dt;
  if (at < 0) {
    s.t += dt;
    return;
  }
  const side = SIDE[p.cut ?? 0];
  if (side != s.side || at < s.t - 1.5 / TICK_HZ) {
    [s.was, s.wasSide, s.t, s.side] = [s.t, s.side, at, side];
  } else {
    s.t = Math.min(Math.max(s.t + dt, at), at + 1 / TICK_HZ);
  }
};

/** Whether a swipe is still being played out, its settle included, or the one before it. */
export const swiping = (s: Swiping | undefined): boolean => !!s && Math.min(s.t, s.was) < SWIPE_END;

const row: number[] = [];
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];

/**
 * The pose with the swipe laid over it at its play head (SWIPE, mirrored for the left claws); the
 * pose itself when none is played.
 */
export const swiped = (pose: Pose, s: Swiping): Pose => {
  if (!swiping(s)) {
    return pose;
  }
  const rot = pose.rot.slice();
  if (s.was < SWIPE_END) {
    layer(pose, rot, s.was, s.wasSide);
  }
  layer(pose, rot, s.t, s.side);
  return { ...pose, rot };
};

/** Lays the swipe of the side `sd` at `t` seconds over the rotations `rot` of `pose`. */
const layer = (pose: Pose, rot: Quat[], t: number, sd: number) => {
  const k = sample(SWIPE, t, row);
  const [arm, other] = sd < 0 ? [J.ARM_L, J.ARM_R] : [J.ARM_R, J.ARM_L];
  // The trunk, the hips first: turned about the spine toward the striking side, bent and leant.
  rot[J.PELVIS] = mul(rot[J.PELVIS], axis(Y, sd * k[0]));
  rot[J.SPINE] = mul(rot[J.SPINE], axis(X, k[1]));
  rot[J.CHEST] = mul(mul(axis(Y, sd * k[2]), rot[J.CHEST]), mul(axis(X, k[3]), axis(Z, sd * k[4])));
  rot[J.NECK] = mul(rot[J.NECK], axis(X, k[5]));
  rot[J.HEAD] = mul(rot[J.HEAD], axis(X, k[6]));
  // The striking shoulder hiked and drawn back, then thrown forward through the strike.
  rot[arm - 1] = mul(rot[arm - 1], mul(axis(Z, sd * k[7]), axis(Y, sd * k[8])));
  // The striking hand where the clip has it from its shoulder, in the clavicle's frame, the elbow
  // toward its pole: the bones keep their twist (reach()), the shoulder within its turn.
  if (k[15] > 0.002) {
    const was = [rot[arm], rot[arm + 1]];
    // Turned out about its own bone first, as a shoulder raised overhead must be.
    rot[arm] = mul(rot[arm], axis(Y, sd * k[19] * TWIST));
    const q = { ...pose, rot };
    const s = solve(q);
    const c = s.rot[arm - 1];
    const to = add(s.pos[arm], turn(c, [sd * k[9], k[10], k[11]]));
    // The elbow where the upper arm swung the shortest way toward the hand would put its point
    // (its bone's back, +z), as the shoulder's hinge has it, leant by the clip's bias.
    const swung = mul(arc(sub(s.pos[arm + 1], s.pos[arm]), sub(to, s.pos[arm])), s.rot[arm]);
    const bias = turn(c, [sd * k[12], k[13], k[14]]);
    reach(q, s, arm, to, add(turn(swung, Z), bias));
    rot[arm] = slerp(was[0], rot[arm], k[15]);
    rot[arm + 1] = slerp(was[1], rot[arm + 1], k[15]);
    // Its wrist bent back over the wind-up and flexed through the slash, about the hand's own z
    // (its back is its x, angles.ts): the claws leading.
    rot[arm + 2] = mul(rot[arm + 2], axis(Z, -sd * k[18] * k[15]));
  }
  // The other arm braced low and forward, a forepaw.
  const [pu, pf] = armOf(-sd, PAW);
  rot[other] = slerp(rot[other], pu, k[16]);
  rot[other + 1] = slerp(rot[other + 1], pf, k[16]);
};

/** A hand's curl `c` through the swipe `s`: opened toward SPREAD as its claws spread (SWIPE's channel 15). */
export const spreadCurl = (c: number, s: Swiping | undefined) =>
  swiping(s)
    ? c + (SPREAD - c) * Math.max(channel(SWIPE, 17, s!.t), channel(SWIPE, 17, s!.was))
    : c;
