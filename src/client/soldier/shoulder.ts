// The rocket launcher on the right shoulder (the user, 2026-12-22): where its underside rests this
// frame, the body alive under its weight, a volley's kick, and the head laid into its sight.
// carried() (carry.ts) holds it there. Every wave is seeded value noise on the runner's id and the
// clock: the same inputs replay the same motion.
import { RUN_SPEED } from '../../shared/constants/core';
import { noise } from '../../shared/maths/noise';
import { TAU } from '../../shared/physics';
import { add } from '../mesh';
import type { Vec3 } from '../mesh';
import { rnd } from '../gait/maths';
import { JOINT as J, axis, mul, turn } from '../rig';
import type { Pose, solve } from '../rig';
import { ROCKET_BODY, ROCKET_HEAD, ROCKET_KICK, ROCKET_LIFE, ROCKET_SHOULDER } from './data/carry';
import type { Runner } from './types';

/**
 * The drift on channel `i` at the clock `t`, in [-1, 1]: seeded value noise at three rates that do
 * not divide each other (ROCKET_LIFE.hz), smooth and broad: a slow noise alone, or a few sines,
 * read as one wave over a second or two (motion-report's periodic).
 */
const drift = (r: Runner, i: number, t: number) => {
  const { hz } = ROCKET_LIFE;
  const s = r.p.id % 97;
  const n = (k: number, f: number) => 2 * noise(t * f + 13.7 * i, 3.1 * k + i, 977 + s) - 1;
  return (
    0.5 * n(0, hz[i % 3]) + 0.32 * n(1, hz[(i + 1) % 3] * 2.3) + 0.18 * n(2, hz[(i + 2) % 3] * 4.7)
  );
};

/** How much of a run's carry he has on: by his speed, less while aiming. */
const strideOf = (r: Runner) =>
  Math.min(Math.hypot(r.p.vx, r.p.vz) / RUN_SPEED, 1.4) * (1 - (1 - ROCKET_LIFE.aimed) * r.aim);

/**
 * A run's beat on channel `i`: the stride's phase a little early or late, its size unlike the
 * last stride's (ROCKET_LIFE.stride), so that no footfall's bounce is the one before it again.
 */
const beat = (r: Runner, i: number): [phase: number, size: number] => {
  const [late, size] = ROCKET_LIFE.stride;
  return [
    r.gait.phase + late * drift(r, i + 1, 0.6 * r.t + 31),
    1 + size * drift(r, i + 2, 0.8 * r.t + 23),
  ];
};

/**
 * The rest of him alive under the weight (ROCKET_BODY): the right shoulder's shrug (radians) and
 * the chest's twist, a drift standing and a beat after each footfall running; the right and the
 * left elbow's drift off their poles (to the right, ahead); the head's nod.
 */
export const alive = (r: Runner) => {
  const B = ROCKET_BODY;
  const { t } = r;
  const st = strideOf(r);
  // The trunk shakes at his speed, aiming or not: only the tube's own carry steadies to aim.
  const sp = Math.min(Math.hypot(r.p.vx, r.p.vz) / RUN_SPEED, 1.4);
  return {
    // The shoulder's shrug settles as he walks off: the stride carries it then.
    shrug:
      B.shrug *
      (1 - B.still * Math.min(st, 1)) *
      (0.5 * drift(r, 0, 0.8 * t + 7) + 0.5 * drift(r, 1, 2.9 * t + 3)),
    // The left shoulder blade's own drift round the chest and up, standing: walking, the stride
    // carries it.
    blade: [0, 1].map(
      k => B.shrug * Math.max(0.25, 1 - 2 * st) * drift(r, 2 - k, (1.7 + 0.6 * k) * t + 37 + 5 * k),
    ),
    // A run shakes the trunk more, off the stride's beat.
    twist: B.twist * (1 + B.run * sp) * drift(r, 2, 0.7 * t + 11),
    right: [0, 1].map(k => B.elbow * drift(r, k + 1, (1.3 - 0.7 * k) * t + 2 + 7 * k)),
    left: [0, 1].map(
      k => B.left * (1 + B.run * sp) * drift(r, k, (1.1 - 0.35 * k) * t + 4 + 9 * k),
    ),
    nod: B.nod * drift(r, 2, 0.5 * t + 17),
    // The left hand's shift along the front grip (metres), from step to step.
    slide: B.slide * st * drift(r, 1, 2.6 * t + 29),
    // How much of the chest's sway the head rides, at his speed (ROCKET_HEAD.ride).
    ride: ROCKET_HEAD.ride * Math.min(sp, 1) * (0.5 + 0.5 * drift(r, 1, 1.9 * t + 61)),
    yaw: B.yaw * (1 + B.run * sp) * drift(r, 0, 0.9 * t + 53),
    bend: [0, 1].map(
      k => B.bend * (1 + B.run * sp) * drift(r, k, (1.4 + 0.5 * k) * t + 41 + 9 * k),
    ),
  };
};

/**
 * Where the launcher's underside rests this frame, in the world: on the top of the right shoulder
 * of the solved trunk `s` (ROCKET_SHOULDER.at), drifting as a weight held up drifts, bouncing on it
 * at each footfall of a run and swaying with the stride, the right foot's a little softer.
 * `x`, `u`, `f` are his heading's right, up and ahead.
 */
export const rested = (s: ReturnType<typeof solve>, r: Runner, x: Vec3, u: Vec3, f: Vec3): Vec3 => {
  const L = ROCKET_LIFE;
  const stride = strideOf(r);
  // Walking it shifts on the shoulder more, from step to step (ROCKET_LIFE.shift).
  const d = [0, 1, 2].map(i => L.drift[i] * (1 + L.shift * stride) * drift(r, i, r.t));
  const [p, size] = beat(r, 0);
  const ph = p - L.lag;
  const bounce = L.bounce * stride * size * Math.cos(2 * TAU * ph);
  const sway = L.sway * stride * Math.sin(TAU * ph) * (Math.sin(TAU * ph) > 0 ? 1 : 0.8);
  // Looking down, the head comes forward over the tube's back end: it rests further out.
  const out = ROCKET_SHOULDER.down * Math.max(0, -r.p.pitch);
  // Sliding, the trunk laid back under it, he lifts it off the shoulder, up and ahead.
  const [ahead, lift] = ROCKET_SHOULDER.slid.map(v => v * r.gait.slid);
  const off = [0, 1, 2].map(
    i => x[i] * (d[0] + sway + out) + u[i] * (d[1] + bounce + lift) + f[i] * (d[2] + ahead),
  );
  return add(add(s.pos[J.ARM_R], turn(s.rot[J.CHEST], ROCKET_SHOULDER.at)), off as Vec3);
};

/** The aim's own wander as he holds the tube up: tangents to the right and up, and its roll (radians). */
export const wander = (r: Runner): [number, number, number] => {
  const [a, b, c] = ROCKET_LIFE.wander;
  return [
    a * drift(r, 2, r.t * 1.1 + 3),
    b * drift(r, 0, r.t * 0.9 + 5),
    c * drift(r, 1, r.t * 0.7 + 8),
  ];
};

/**
 * A volley's kick, from the seconds since it left (Runner.since): how far the launcher is thrown
 * back (metres), its nose up and to the side (tangents). It rocks back at once, settles past its
 * rest and back; each volley's own size and side from the shot count.
 */
export const kicked = (r: Runner): [number, number, number] => {
  const K = ROCKET_KICK;
  const k = Math.max(0, 1 - r.since / K.time);
  if (!k) {
    return [0, 0, 0];
  }
  const e = k * k - 0.18 * Math.sin(Math.PI * k) * (1 - k);
  const n = r.p.shots ?? 0;
  const vary = 1 + K.spread * (2 * rnd(r.p.id, n) - 1);
  return [K.back * e * vary, K.up * e * vary, K.side * e * (0.3 + 0.7 * rnd(r.p.id, n + 17))];
};

/**
 * The head laid into the tube's sight: the neck rolls toward the right shoulder, more aiming, the
 * head a share after it and lagging its drift, so the cheek settles onto the sight and keeps living;
 * the neck turns a little and nods on its own drift.
 */
export const sighted = (q: Pose, r: Runner) => {
  const H = ROCKET_HEAD;
  const roll = H.roll[1] + (H.roll[0] - H.roll[1]) * r.aim;
  const [a, b] = [drift(r, 1, r.t), drift(r, 1, r.t - H.lag)].map(v => roll + H.sway * v);
  // On the move he glances about off the tube's line, at his speed (ROCKET_HEAD.look).
  const sp = Math.min(Math.hypot(r.p.vx, r.p.vz) / RUN_SPEED, 1);
  // Each footfall jars it round, sharp, not a sine (ROCKET_HEAD.jar), a little more or less each.
  const [ph, size] = beat(r, 6);
  const jar = H.jar * sp * size * Math.sin(TAU * ph) ** 5;
  const yaw =
    H.turn * (0.5 + 0.5 * drift(r, 0, r.t * 0.8)) + H.look * sp * drift(r, 2, r.t * 1.7 + 71) + jar;
  const nod = alive(r).nod;
  q.rot[J.NECK] = mul(
    q.rot[J.NECK],
    mul(mul(axis([0, 1, 0], -yaw), axis([1, 0, 0], nod)), axis([0, 0, 1], -a * (1 - H.head))),
  );
  q.rot[J.HEAD] = mul(q.rot[J.HEAD], axis([0, 0, 1], -b * H.head));
};
