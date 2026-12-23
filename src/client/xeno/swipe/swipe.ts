// The xeno's claw swipe in the third person (data.ts): a feral slash laid over the prowl's
// pose, and the play head both views share. Visual only: the swing's ticks (PUNCHES' CLAW) and its
// strike stay the host's.
import { clawing, swingOf } from '../../../shared/blade';
import { TAILS } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';
import { speedOf } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { channel } from '../../clip/clip';
import { SIDE, armOf, bare } from '../../gait/fists';
import { JOINT as J, axis, mul, slerp, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { add, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { arc, reach } from '../../body/reach';
import { unwrung } from './charge/arm';
import { CHANNELS, ROW, bodyRow, braced, lasting, reinOf } from './charge/body';
import { createLegs, planted, reined } from './charge/legs';
import {
  STAGE,
  clear,
  createCharge,
  dropOn,
  holdOn,
  holding,
  looseOn,
  sway,
} from './charge/charge';
import type { Charge } from './charge/charge';
import {
  FOLD_ARM,
  FOLD_LIFE,
  FOLD_SHOULDER,
  HIP_MOST,
  RUN_AT,
  RUN_KEEP,
  RUN_RATE,
  THROW_ARM,
  TOP,
} from './charge/data';
import { PAW, SPREAD, SWIPE, TWIST } from './data';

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
  /** The charge of the one and of the other (charge/), and the runner's own clock for its life, seconds. */
  now: Charge;
  old: Charge;
  clock: number;
  /** How much it runs, 0 to 1, eased; the hips' height as last braced and when (braced()). */
  run: number;
  hip: number;
  hipAt: number;
  /** The braced legs' rotations, kept (charge/legs.ts). */
  legs: number[][];
}

export const createSwiping = (): Swiping => ({
  t: Infinity,
  side: 1,
  was: Infinity,
  wasSide: 1,
  now: createCharge(),
  old: createCharge(),
  clock: 0,
  run: 0,
  hip: 0,
  hipAt: -1,
  legs: createLegs(),
});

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
 * tick ahead of them nor behind, and from the start again at each new swing. Held (FIRE down from
 * its start), it waits at the wind-up's top as the host does; a charge dropped there strikes nothing.
 */
export const swipeOn = (s: Swiping, p: PlayerState, dt: number) => {
  const at = clawAt(p);
  s.clock += dt;
  s.run += (Math.min(speedOf(p) / RUN_AT, 1) - s.run) * (1 - Math.exp(-RUN_RATE * dt));
  s.was += dt;
  s.old.loose += dt;
  if (s.old.stage === STAGE.DROPPED && dropOn(s.old, dt)) {
    clear(s.old);
    s.was = Infinity;
  }
  const c = s.now;
  if (at < 0) {
    if (c.stage === STAGE.HELD || c.stage === STAGE.DROPPED) {
      if (dropOn(c, dt)) {
        clear(c);
        s.t = Infinity;
      }
      return;
    }
    s.t += dt;
    c.loose += dt;
    return;
  }
  const side = SIDE[p.cut ?? 0];
  const again = c.stage === STAGE.DROPPED || (c.stage === STAGE.LOOSED && !p.heavy);
  if (side != s.side || again || at < s.t - 1.5 / TICK_HZ) {
    [s.was, s.wasSide, s.t, s.side] = [s.t, s.side, at, side];
    [s.old, s.now] = [c, clear(s.old)];
    if (s.old.stage === STAGE.HELD) {
      // Its release was never seen (a snapshot lost): let go of, not left up.
      s.old.stage = STAGE.DROPPED;
    }
  } else {
    s.t = Math.min(Math.max(s.t + dt, at), at + 1 / TICK_HZ);
  }
  if (p.heavy) {
    looseOn(s.now, p, dt);
  } else if (holding(p)) {
    holdOn(s.now, p, dt);
    s.t = Math.min(s.t, TOP);
  } else if (s.now.stage === STAGE.HELD) {
    // Let go: at the top a tap, before it a plain swipe.
    s.now.stage = s.t >= TOP ? STAGE.TAPPED : STAGE.PLAIN;
  }
};

/** Whether a swipe is still being played out, its settle included, or the one before it. */
export const swiping = (s: Swiping | undefined): boolean =>
  !!s && (lasting(s.now, s.t) || lasting(s.old, s.was));

const row: number[] = Array.from({ length: ROW }, () => 0);
/** The hips' and the head's channels of both strokes together (braced()). */
const brace: number[] = Array.from({ length: CHANNELS }, () => 0);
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
  brace.fill(0);
  if (lasting(s.old, s.was)) {
    layer(pose, rot, s.old, s.was, s.wasSide, s.clock, s.run);
  }
  layer(pose, rot, s.now, s.t, s.side, s.clock, s.run);
  if (brace[22] <= 0) {
    reined(rot, reinOf(s.now), s.legs);
    return { ...pose, rot };
  }
  // On the run the legs are the gait's: the trunk alone coils far, the hips a little.
  brace[20] *= 1 - RUN_KEEP * s.run;
  const q = braced(pose, rot, brace, s.clock);
  // The hips no faster up or down than HIP_MOST: at a sprint, which it runs on all fours but for its
  // claws, the upright gait's drop for a frame now and then.
  const dt = s.clock - s.hipAt;
  if (dt > 0 && dt < 0.1) {
    s.hip = Math.min(Math.max(q.hips[1], s.hip - HIP_MOST * dt), s.hip + HIP_MOST * dt);
  } else if (dt) {
    s.hip = q.hips[1];
  }
  s.hipAt = s.clock;
  planted(pose, q, s.hip, Math.min(1.5 * brace[22], 1), s.run, s.legs);
  reined(q.rot, reinOf(s.now), s.legs);
  return q;
};

/** The other arm folded, then thrown back, for the right claws' stroke and for the left's (a little less). */
const COUNTER = [FOLD_ARM, THROW_ARM].map(a => [
  armOf(-1, a),
  armOf(
    1,
    a.map(v => 0.93 * v),
  ),
]);

/** Lays the stroke `c` of the side `sd` at `t` seconds over the rotations `rot` of `pose`. */
const layer = (
  pose: Pose,
  rot: Quat[],
  c: Charge,
  t: number,
  sd: number,
  clock: number,
  run: number,
) => {
  const k = row;
  bodyRow(c, t, sd, clock, k);
  // On the run the hips' turn goes to the chest: the legs keep their line.
  const kept = k[0] * RUN_KEEP * run * Math.min(4 * k[22], 1);
  k[0] -= kept;
  k[2] += 0.6 * kept;
  for (let i = 20; i < CHANNELS; i++) {
    brace[i] = Math.min(brace[i] + k[i], 1);
  }
  const [arm, other] = sd < 0 ? [J.ARM_L, J.ARM_R] : [J.ARM_R, J.ARM_L];
  // The trunk, the hips first: turned about the spine toward the striking side, bent and leant.
  rot[J.PELVIS] = mul(rot[J.PELVIS], axis(Y, sd * k[0]));
  rot[J.SPINE] = mul(rot[J.SPINE], mul(axis(X, k[1] + k[25]), axis(Z, -sd * k[26])));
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
    unwrung(pose, rot, arm);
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
  // Charged, it folds over the chest for the wind-up, then is thrown back as the blow goes.
  for (let i = 0; i < 2; i++) {
    const w = k[23 + i];
    if (w > 0) {
      const [u, f] = COUNTER[i][sd < 0 ? 1 : 0];
      rot[other - 1] = mul(rot[other - 1], axis(Y, -sd * FOLD_SHOULDER[i] * w));
      // Never held still: it works against the strain, the elbow and the shoulder each at its own pace.
      const [shrug, flex] = [sway(1.9 * clock, 50 + sd), sway(1.27 * clock - 0.2, 53 + sd)];
      rot[other] = slerp(rot[other], mul(u, axis(Z, FOLD_LIFE[0] * shrug)), w);
      rot[other + 1] = slerp(rot[other + 1], mul(f, axis(X, FOLD_LIFE[1] * flex)), w);
    }
  }
};

/** How wide the claws are spread `t` seconds into the stroke `c`: wide all through a charged one's strike. */
const opened = (c: Charge, t: number) =>
  c.stage === STAGE.DROPPED ? c.share : channel(SWIPE, 17, t);

/** A hand's curl `c` through the swipe `s`: opened toward SPREAD as its claws spread (SWIPE's channel 15). */
export const spreadCurl = (c: number, s: Swiping | undefined) =>
  swiping(s) ? c + (SPREAD - c) * Math.max(opened(s!.now, s!.t), opened(s!.old, s!.was)) : c;
