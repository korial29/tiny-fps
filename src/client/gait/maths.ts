import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import { turn } from '../rig';
import { cross } from '../mesh';
import { clamp } from '../../shared/maths/clamp';
import { TAU } from '../../shared/physics';
import { inv } from '../body/constants';
import { ease } from '../shape/ease';
import { sinHash } from '../shape/sinhash';
import { KNEE_IN, KNEE_OUT, THIGH, SHIN, SOLE } from './data/maths';
export { THIGH, SHIN, SOLE, ARM_M, FORE_M, LEG, ANKLE_IN, ANKLE_OUT, SHORT } from './data/maths';

export const [X, Y, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
export { TAU, clamp, ease, inv };
export const arc = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** Per player and per number, in [0, 1). */
export const rnd = (id: number, n: number) => sinHash(id * 78.233 + n * 37.719);
/** p a + q b. */
export const lin = (a: Vec3, p: number, b: Vec3, q = 0) =>
  [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q] as Vec3;
/** Not Math.hypot(...a): its spread costs several times the sum (the gait calls it per limb). */
export const unit = (a: Vec3) =>
  lin(a, 1 / (Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1), a);
/** The part of `v` across the unit vector `u`. */
export const perp = (v: Vec3, u: Vec3) => lin(v, 1, u, -(v[0] * u[0] + v[1] * u[1] + v[2] * u[2]));
/** Smooth minimum: the lower of two, rounded over a band of k. */
export const low = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};

/** The rotation whose x axis is `x` and whose y axis points up the bone, opposite to `d`. */
export const frame = (x: Vec3, d: Vec3): Quat => {
  const y: Vec3 = [-d[0], -d[1], -d[2]];
  const z = cross(x, y);
  // The matrix of the axes as a quaternion, through its largest term, which stays sound at a half turn.
  const t0 = x[0] + y[1] + z[2];
  const t1 = x[0] - y[1] - z[2];
  const t2 = y[1] - x[0] - z[2];
  const t3 = z[2] - x[0] - y[1];
  // The first largest, as indexOf(max) found it; no spread nor table: limb() calls it per bone.
  const m = Math.max(t0, t1, t2, t3);
  const i = t0 == m ? 0 : t1 == m ? 1 : t2 == m ? 2 : 3;
  const h = 1 + m;
  const [a, b, c] = [y[2] - z[1], z[0] - x[2], x[1] - y[0]];
  const [u, v, w] = [y[0] + x[1], z[0] + x[2], z[1] + y[2]];
  const q: Quat =
    i == 0 ? [a, b, c, h] : i == 1 ? [h, u, v, a] : i == 2 ? [u, h, w, b] : [v, w, h, c];
  const n = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
};

/**
 * Where a knee points (limb()'s `f`) for the leg of side `s` (-1 left, 1 right) from the hip `h` to
 * the ankle `t`: about the pelvis's hinge across, `across` (unit, world), turned with the foot's
 * yaw `fy` off the pelvis's `yaw` only as far as the hip turns (KNEE_OUT, KNEE_IN). The bend then
 * stays in the leg's plane through the pelvis: a knee never goes in across the line from its hip to
 * its ankle, whichever way the foot points. A leg folded short (a clip laid over it after) or (by
 * `over`) one whose ankle is over its hip bends toward `ahead` instead, the foot's way without it.
 */
/** kneePole()'s answer, rewritten by each call: limb() and reach() read it at once. */
const pole: Vec3 = [0, 0, 0];

export const kneePole = (
  across: Vec3,
  yaw: number,
  fy: number,
  s: number,
  h: Vec3,
  t: Vec3,
  ahead?: Vec3,
  over = 0,
): Vec3 => {
  // Per frame and per leg: scalars, no arrays.
  const d = -s * clamp(-s * arc(yaw, fy), -KNEE_IN, KNEE_OUT);
  const c = d ? Math.cos(d) : 1;
  const n = d ? Math.sin(d) : 0;
  const ax = across[0] * c + across[2] * n;
  const ay = across[1];
  const az = across[2] * c - across[0] * n;
  const vx = t[0] - h[0];
  const vy = t[1] - h[1];
  const vz = t[2] - h[2];
  const len = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1e-6;
  const ux = vx / len;
  const uy = vy / len;
  const uz = vz / len;
  // A leg folded up short (its ankle near the hip, a clip laid over it after) has no sure plane,
  // and one whose ankle rises over the hip would fold its knee back.
  const fx = ahead ? ahead[0] : -Math.sin(fy);
  const fy_ = ahead ? ahead[1] : 0;
  const fz = ahead ? ahead[2] : -Math.cos(fy);
  const up = over
    ? over *
      Math.max(
        0,
        ux * (across[1] * fz - across[2] * fy_) +
          uy * (across[2] * fx - across[0] * fz) +
          uz * (across[0] * fy_ - across[1] * fx),
      )
    : 0;
  const k = clamp((len - 0.25) / 0.2);
  const w = 0.05 + up;
  pole[0] = (ay * uz - az * uy) * k + fx * w;
  pole[1] = (az * ux - ax * uz) * k + fy_ * w;
  pole[2] = (ax * uy - ay * ux) * k + fz * w;
  return pole;
};

/**
 * The world rotations of the two bones of a limb (lengths `a` and `b`, a leg by default) that put
 * the end at `t` from the root at `h`, the middle joint toward `f`. A knee or an elbow bends about
 * the one axis (`k` -1 for an arm, which folds the other way), so it never turns backward; a target
 * out of reach leaves the limb straight.
 */
export const limb = (h: Vec3, t: Vec3, f: Vec3, a_ = THIGH, b_ = SHIN, k = 1): [Quat, Quat] => {
  const v = lin(t, 1, h, -1);
  const len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1e-6;
  const d = clamp(len, 0.2, (a_ + b_) * 0.999);
  const u = lin(v, 1 / len, v);
  const w = unit(perp(f, u));
  const c = clamp((a_ * a_ + d * d - b_ * b_) / (2 * a_ * d), -1, 1);
  const a = lin(u, c, w, Math.sqrt(1 - c * c));
  const b = unit(lin(u, d, a, -a_));
  const x = lin(cross(u, w), k, u);
  return [frame(x, a), frame(x, b)];
};

/**
 * A hand laid flat, its back toward `back` (+x of the right hand, -x of the left), the fingers
 * between the forearm's line (world rotation `fore`) and `lead`, as far as the flat lets them: a
 * forearm pointed into the flat alone left the fingers no sure way, and they turned up and back.
 */
export const palmOn = (fore: Quat, back: Vec3, lead: Vec3 = [0, 0, 0]): Quat => {
  const x = unit(back);
  const d = unit(perp(lin(turn(fore, [0, -1, 0]), 1, lead, 1), x));
  return frame(x, d);
};

/**
 * How far the ankle moves forward and up from where it stands with the foot flat, when the foot
 * is pitched `t` (toes up positive): it turns about the heel, or about the ball once the toes
 * point down. The heel is 7 cm behind the ankle and the ball 13 cm ahead, the sole 6 cm below.
 */
export const roll = (t: number): [number, number] => {
  const [a, d] = [Math.abs(t), t > 0 ? 0.07 : 0.13];
  const [s, c] = [Math.sin(a), Math.cos(a)];
  return [(t > 0 ? -1 : 1) * (d * (1 - c) + SOLE * s), SOLE * (c - 1) + d * s];
};
