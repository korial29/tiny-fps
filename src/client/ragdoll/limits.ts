// How far each joint of the rig (rig.ts) turns from its rest, as a body's would: a swing of the
// bone it carries (a rotation vector across it, boxed on the parent's x, y and z) and a twist
// about it. The ragdoll keeps its pose inside them; a keyed animation could too. Radians, in the
// parent's frame, signs as the rig turns: +x bends an arm or a thigh forward, -x a knee back and
// the trunk or the head forward; -z takes the left arm or leg out to the left. Pure, no DOM.
import { JOINT as J, JOINTS, PARENT, REST } from '../rig';
import type { Quat } from '../rig';
import type { Vec3 } from '../mesh';

/** [twist min, twist max, x min, x max, y min, y max, z min, z max]. */
export type Limit = [number, number, number, number, number, number, number, number];

/** No limit: the pelvis, the root, turns freely. */
const FREE: Limit = [-9, 9, -9, 9, -9, 9, -9, 9];

/** The middle and the left side; the right is the left mirrored (mirror()). */
const MID: Partial<Record<number, Limit>> = {
  [J.SPINE]: [-0.35, 0.35, -0.55, 0.35, -0.1, 0.1, -0.35, 0.35],
  [J.CHEST]: [-0.35, 0.35, -0.45, 0.25, -0.1, 0.1, -0.3, 0.3],
  [J.NECK]: [-0.8, 0.8, -0.8, 0.5, -0.1, 0.1, -0.5, 0.5],
  [J.HEAD]: [-0.6, 0.6, -0.5, 0.45, -0.1, 0.1, -0.35, 0.35],
};
const LEFT: Partial<Record<number, Limit>> = {
  [J.CLAVICLE_L]: [-0.2, 0.2, -0.1, 0.1, -0.3, 0.3, -0.25, 0.35],
  [J.ARM_L]: [-1, 1, -0.9, 2.9, -0.15, 0.15, -2.6, 0.4],
  // The elbow is a hinge: it bends forward only, never back.
  [J.FOREARM_L]: [-1.2, 1.2, 0, 2.5, -0.08, 0.08, -0.08, 0.08],
  // The wrist bends both ways, a little to the sides, and hardly twists: the forearm does.
  [J.HAND_L]: [-0.15, 0.15, -1.1, 1.1, -0.1, 0.1, -0.3, 0.5],
  [J.THIGH_L]: [-0.6, 0.6, -0.5, 1.7, -0.15, 0.15, -0.9, 0.25],
  // The knee too, backward only.
  [J.SHIN_L]: [-0.15, 0.15, -2.5, 0, -0.03, 0.03, -0.03, 0.03],
  [J.FOOT_L]: [-0.3, 0.3, -0.8, 0.4, -0.25, 0.25, -0.3, 0.3],
  [J.TOE_L]: [-0.05, 0.05, -0.3, 0.8, -0.05, 0.05, -0.05, 0.05],
};

/** A left limit for the right side: x as it is, y, z and the twist the other way. */
const mirror = ([t0, t1, x0, x1, y0, y1, z0, z1]: Limit): Limit => [
  -t1,
  -t0,
  x0,
  x1,
  -y1,
  -y0,
  -z1,
  -z0,
];

/** Each joint's limit. */
export const LIMITS: Limit[] = Array.from({ length: JOINTS }, (_, j) => {
  const left = LEFT[j];
  const right = LEFT[j - 4];
  return MID[j] ?? left ?? (right && j > J.CLAVICLE_L ? mirror(right) : undefined) ?? FREE;
});

const unit = ([x, y, z]: Vec3): Vec3 => {
  const n = Math.hypot(x, y, z) || 1;
  return [x / n, y / n, z / n];
};

/** The axis each joint twists about: the bone it carries, its first child's rest offset. */
export const AXES: Vec3[] = Array.from({ length: JOINTS }, (_, j) => {
  const c = PARENT.indexOf(j);
  if (c >= 0) {
    return unit(REST[c]);
  }
  // The ends: the head up, a hand down along the forearm, the toes ahead.
  return j == J.HEAD ? [0, 1, 0] : j == J.HAND_L || j == J.HAND_R ? [0, -1, 0] : [0, 0, -1];
});

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** `q`, the local rotation of joint `j`, brought inside its limit. */
export const limit = (j: number, q: Quat): Quat => {
  const L = LIMITS[j];
  if (L === FREE) {
    return q;
  }
  let [x, y, z, w] = q;
  if (w < 0) {
    [x, y, z, w] = [-x, -y, -z, -w];
  }
  // Swing and twist: the twist is q's part about the bone, the swing what turns the bone.
  const t = AXES[j];
  const d = x * t[0] + y * t[1] + z * t[2];
  const tn = Math.hypot(d, w);
  const [tx, ty, tz, tw] =
    tn < 1e-9 ? [0, 0, 0, 1] : [(t[0] * d) / tn, (t[1] * d) / tn, (t[2] * d) / tn, w / tn];
  const twist = clamp(2 * Math.atan2(d, w), L[0], L[1]);
  // swing = q * inverse(twist)
  const sx = tw * x - w * tx - y * tz + z * ty;
  const sy = tw * y - w * ty - z * tx + x * tz;
  const sz = tw * z - w * tz - x * ty + y * tx;
  const sw = tw * w + x * tx + y * ty + z * tz;
  const sn = Math.hypot(sx, sy, sz);
  const ang = 2 * Math.atan2(sn, sw);
  const k = sn < 1e-9 ? 0 : ang / sn;
  const rv: Vec3 = [
    clamp(sx * k, L[2], L[3]),
    clamp(sy * k, L[4], L[5]),
    clamp(sz * k, L[6], L[7]),
  ];
  const a = Math.hypot(...rv);
  const s = a < 1e-9 ? 0 : Math.sin(a / 2) / a;
  const swing: Quat = [rv[0] * s, rv[1] * s, rv[2] * s, Math.cos(a / 2)];
  const h = Math.sin(twist / 2);
  const tq: Quat = [t[0] * h, t[1] * h, t[2] * h, Math.cos(twist / 2)];
  // swing then twist
  const [ax, ay, az, aw] = swing;
  const [bx, by, bz, bw] = tq;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
};
