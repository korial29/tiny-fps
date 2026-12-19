// The Dictator's laugh on his throne (phase 1, the user's brief 2026-12-19: seated, laughing at the
// fighters; head back, shoulders shaking, a hand on the armrest). A looping pose over the gait's:
// the pelvis on the cushion and reclined, the feet forward and flat, the right hand on its armrest
// and the left on his thigh (two-bone reach, body/reach.ts).
// Never regular (the user, 2026-12-19: "too stiff, not human enough; always add imperfections"):
// a phrase of LAUGH.phrase seconds holds bursts of unequal strength and length, a pause with a
// breath in and the left hand rubbing his thigh, a foot shifting; the right hand slaps the armrest
// at uneven times, a double tap among them; the shake is three incommensurate layers whose phase
// wanders; every joint drifts on smooth value noise, the chest leading, the shoulders after it
// (the right more), the head last, overshooting. All of it loops on the phrase.
import { reach } from '../body/reach';
import { inv } from '../body/constants';
import type { Vec3 } from '../mesh';
import { IDENTITY, JOINT as J, axis, mul, solve, turn } from '../rig';
import type { Pose, Quat } from '../rig';
import { back, span } from '../shape/ease';
import { noise } from '../../shared/maths/noise';
import { LAUGH } from './data';

const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];
/** The noise's seed: his own. */
const SEED = 1917;

/** `t` seconds in the phrase, [0, phrase). */
const inPhrase = (t: number) => {
  const P = LAUGH.phrase;
  return ((t % P) + P) % P;
};

/** Smooth noise in [-1, 1] of the channel `k` at `t`, looping on the phrase. */
const drift = (t: number, k: number) => {
  const c = LAUGH.cells;
  return 2 * noise((inPhrase(t) / LAUGH.phrase) * c, k * 3.7, SEED, c) - 1;
};

/** A bump of 0 to 1 and back over [a, b], smooth. */
const bump = (u: number, a: number, b: number) => Math.sin(Math.PI * span(u, a, b));

/** How hard he laughs `t` seconds in, 0 to a little over 1: the phrase's bursts, each thrown in and dying. */
export const burst = (t: number) => {
  const u = inPhrase(t);
  let e = 0;
  // This phrase's bursts and the last one's tail, which runs over its end.
  for (const v of [u, u + LAUGH.phrase]) {
    for (const [s, a, len] of LAUGH.bursts) {
      const k = v - s;
      if (k > 0 && k < len * 1.3) {
        e += a * back(k / 0.3, 6) * (1 - span(k, 0.3 * len, 1.3 * len)) ** 1.4;
      }
    }
  }
  return e;
};

/** The shake at `t`: three layers at whole cycles a phrase, their phase wandering. */
const shaking = (t: number) => {
  const u = inPhrase(t);
  const w = LAUGH.wander * drift(t, 1);
  return LAUGH.shakes.reduce(
    (sum, [n, k], i) => sum + k * Math.sin((2 * Math.PI * n * u) / LAUGH.phrase + w * (i + 1) + i),
    0,
  );
};

/** The right hand's rise off the armrest at `t`: a slap's quick lift and hard fall. */
const slapping = (t: number) => {
  const u = inPhrase(t);
  const [len, up] = LAUGH.slap;
  let h = 0;
  for (const [at, high] of LAUGH.slaps) {
    const k = (u - at) / len;
    if (k > 0 && k < 1) {
      const rise = k < up ? Math.sin((Math.PI / 2) * (k / up)) : 1 - ((k - up) / (1 - up)) ** 2;
      h = Math.max(h, high * rise);
    }
  }
  return h;
};

/** His hands' curls at `t` (left, right): drifting, the right opening as it rises to slap. */
export const curlsOf = (t: number): [number, number] => {
  const f = LAUGH.drift.fingers;
  return [
    LAUGH.curl + f * drift(t, 20) + 0.05,
    Math.max(0.02, LAUGH.curl + f * drift(t, 21) - 1.5 * slapping(t)),
  ];
};

/** How broad his grin is at `t`, 0 to 1: wide in the bursts, a smile in the pause. */
export const mirthOf = (t: number) => Math.min(1, 0.5 + 0.5 * burst(t - 0.05));

/** The pose `pose` (the gait's, his place and yaw) seated and laughing at the time `t` (seconds). */
export const laughing = (pose: Pose, t: number): Pose => {
  const L = LAUGH;
  const D = L.drift;
  const u = inPhrase(t);
  const [lp, ls, lc, lr, ll, ln, lh] = L.lag;
  const e = (d: number) => burst(t - d);
  const sh = (d: number) => shaking(t - d);
  const n = (k: number, d = 0) => drift(t - d, k);
  // The breath: slow under all of it, deep at the pause's breath in, out in the next burst.
  const [i0, i1, deep] = L.inhale;
  const breath =
    D.breath * Math.sin((2 * Math.PI * 3 * u) / L.phrase) + deep * bump(u, i0, i1 + 0.4);
  const rot: Quat[] = pose.rot.map(() => [...IDENTITY] as Quat);
  // His weight shifting on the cushion, bounced by the laugh.
  const hips: Vec3 = [
    L.hips[0] + D.hips[0] * n(2),
    L.hips[1] + D.hips[1] * (n(3) + e(lp) * sh(lp)),
    L.hips[2] + D.hips[2] * n(4),
  ];
  const q: Pose = { ...pose, hips, rot };
  const yaw = axis(Y, pose.yaw);
  const [pr, pz, py] = D.pelvis;
  rot[J.PELVIS] = mul(
    axis(Y, py * n(5)),
    mul(axis(Z, pz * n(6)), axis(X, L.recline + pr * n(7) + 0.3 * L.shake * e(lp) * sh(lp))),
  );
  rot[J.SPINE] = mul(
    axis(Z, -0.5 * pz * n(6, 0.2)),
    axis(X, L.spine + L.arch[0] * e(ls) + D.spine * n(8) + breath),
  );
  rot[J.CHEST] = mul(
    axis(Y, D.spine * n(9)),
    axis(
      X,
      L.chest + L.arch[1] * e(lc) + L.shake * e(lc) * sh(lc) + D.spine * n(10) + 0.6 * breath,
    ),
  );
  // The head back with each burst, after the chest, past it and back; tilted and turned its own way.
  const nod = (d: number) => L.throw * e(d) + 0.3 * L.shake * e(d) * sh(d);
  rot[J.NECK] = mul(
    axis(Y, D.neck * n(11)),
    axis(X, L.neck + 0.4 * nod(ln) + D.neck * 0.5 * n(12)),
  );
  rot[J.HEAD] = mul(
    axis(Y, D.head * n(13, 0.1)),
    mul(axis(Z, L.tilt * (0.6 + 0.4 * e(lh)) + D.head * n(14)), axis(X, L.head + 0.6 * nod(lh))),
  );
  // The shoulders up as he laughs, shaking: the right more and sooner than the left.
  const lift = (k: number, d: number) =>
    L.lift[k] * e(d) * (0.6 + 0.4 * sh(d)) + 0.3 * L.lift[k] * bump(u, i0, i1);
  rot[J.CLAVICLE_R] = axis(Z, lift(0, lr));
  rot[J.CLAVICLE_L] = axis(Z, -lift(1, ll));
  for (const [j, s, k] of [
    [J.THIGH_R, 1, 15],
    [J.THIGH_L, -1, 16],
  ]) {
    rot[j] = mul(axis(Z, s * (L.spread + 0.5 * D.knee * n(k))), axis(X, L.hip));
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
  // The feet drift a little; the right one shifts forward and out in the pause, back at the end.
  const [fx, fy, fz] = L.feet;
  const [s0, s1, fwd, out] = L.shift;
  const step = span(u, s0, s1) - span(u, L.phrase - 0.8, L.phrase);
  const raise = 0.015 * (bump(u, s0, s1) + bump(u, L.phrase - 0.8, L.phrase));
  const fd = D.hand;
  const kneeR = turn(yaw, [0.2 + D.knee * n(18), 0.3, -1]);
  const kneeL = turn(yaw, [-0.2 + D.knee * n(23), 0.3, -1]);
  reach(
    q,
    s,
    J.THIGH_R,
    at([fx + out * step + fd * n(17), fy + raise, fz - fwd * step]),
    kneeR,
    true,
  );
  reach(q, s, J.THIGH_L, at([-fx + fd * n(19), fy, fz + fd * n(22)]), kneeL, true);
  s = solve(q);
  // The left hand on his thigh: drifting, rising with the laugh, rubbing the thigh in the pause.
  const [r0, r1, strokes, rubbed] = L.rub;
  const rub = rubbed * Math.sin(2 * Math.PI * strokes * span(u, r0, r1)) * bump(u, r0, r1);
  const left = [
    L.left[0] + D.hand * n(24),
    L.left[1] + 0.025 * e(ll) * (1 + sh(ll)),
    L.left[2] + D.hand * n(25) - rub,
  ];
  // The right hand slaps the armrest, up and forward off it and down hard; else rests, drifting.
  const slap = slapping(t);
  const right = [
    L.right[0] + 0.5 * D.hand * n(26),
    L.right[1] + slap,
    L.right[2] - 0.5 * slap + 0.5 * D.hand * n(27),
  ];
  reach(q, s, J.ARM_R, at(right), turn(yaw, L.rightPole as Vec3));
  reach(q, s, J.ARM_L, at(left), turn(yaw, L.leftPole as Vec3));
  rot[J.FOREARM_R] = mul(rot[J.FOREARM_R], axis(Y, -L.pronate + 0.6 * D.wrist * n(28)));
  rot[J.FOREARM_L] = mul(rot[J.FOREARM_L], axis(Y, L.pronate + 0.3 * D.wrist * n(29)));
  s = solve(q);
  // The feet flat on the floor, rolling a little heel to toe (the right lifting as it shifts); the
  // hands palms down, the wrists drifting, the right cocked up as it rises to slap.
  for (const [foot, shin, k] of [
    [J.FOOT_R, J.SHIN_R, 30],
    [J.FOOT_L, J.SHIN_L, 31],
  ]) {
    const roll = D.foot * n(k) + (foot === J.FOOT_R ? 4 * raise : 0);
    rot[foot] = mul(inv(s.rot[shin]), mul(yaw, axis(X, roll)));
    rot[foot + 1] = axis(X, -0.5 * D.foot * n(k + 2));
  }
  const cock = 4 * slap;
  const palm = (k: number) => axis(X, 1.45 + D.wrist * n(k));
  rot[J.HAND_R] = mul(
    inv(s.rot[J.FOREARM_R]),
    mul(yaw, mul(axis(Z, Math.PI / 2), mul(axis(X, -cock), palm(34)))),
  );
  rot[J.HAND_L] = mul(
    inv(s.rot[J.FOREARM_L]),
    mul(yaw, mul(axis(Y, L.splay), mul(axis(Z, -Math.PI / 2), palm(35)))),
  );
  return q;
};
