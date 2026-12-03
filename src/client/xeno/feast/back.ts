// The back of an execution's killer (the user, 2026-12-03: it did not move, where such blows are
// mostly the back's). The trunk has three joints: turned the same way together they only lean it, so
// the pelvis tilts against the two above it, which makes a curve of them. Each takes its part of it
// later than the one under it, the shoulders last. The hands and the feet stay where the pose has
// them: the blows land where they did.
import { reach, shrug } from '../../body/reach';
import { add, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, slerp, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { clamp, ease, length, num, X } from './helpers';

const [Y, Z]: Vec3[] = [
  [0, 1, 0],
  [0, 0, 1],
];

/** [tick, curl, side, hard]: the back rounded (arched under 0), and bent to his left, radians from the pelvis to the shoulders; a blow's key is `hard` (along()). */
export type Spine = [tick: number, curl: number, side: number, hard?: boolean][];

/** What both hands hold together, turned about the right hand and moved, in the world. */
export type Grip = [Quat, Vec3];

/** How many ticks before the chest the pelvis and the loins move, and after it the shoulders and the neck. */
const LEAD = [4, 2, 0, -2, -3];

/** What else a back goes through in a pose. */
interface More {
  /** Its breath, radians. */
  breath?: number;
  /** Its shoulders go with its hands (shrug()), for a pose in which they do not yet. */
  raise?: boolean;
  /** Moves the hands with what they hold. */
  grip?: Grip;
  /** Curl and side over the keys', at a tick. */
  also?: (e: number) => [number, number];
  /** The shoulders turned to its left on the hips, radians. */
  twist?: number;
  /** How far the head is kept up over the curl, 1 as a man's. */
  nod?: number;
  /** The hips moved (Pose.hips), metres. */
  shift?: Vec3;
  /** Where the feet and the hands go from where they are, by the limb's root (LIMBS), in the world. */
  move?: Map<number, Vec3>;
  /** The pose solved, when it is already. */
  was?: ReturnType<typeof solve>;
}

/** The curl and the side of `keys` at tick `e`, as along() eases them. */
const bowed = (keys: Spine, e: number): [number, number] => {
  let i = 0;
  while (i < keys.length - 1 && e >= keys[i + 1][0]) {
    i++;
  }
  const [a, b] = [keys[i], keys[i + 1] ?? keys[i]];
  const x = clamp((e - a[0]) / (b[0] - a[0] || 1));
  const u = b[3] ? x * x : ease(x);
  return [num(a[1], b[1], u), num(a[2], b[2], u)];
};

/** A limb's root, and the way its middle joint points when it is straight. */
const LIMBS: [number, Vec3][] = [
  [J.THIGH_L, [0, 0.2, -1]],
  [J.THIGH_R, [0, 0.2, -1]],
  [J.ARM_L, [-0.5, -1, 0.3]],
  [J.ARM_R, [0.5, -1, 0.3]],
];

/**
 * The `pose` with its back on `keys` at tick `e`, the share `w` of it, and what `more` says.
 */
export const spine = (
  pose: Pose,
  keys: Spine,
  e: number,
  w: number,
  { breath = 0, raise, grip, also, twist = 0, nod = 1, shift, move, was = solve(pose) }: More = {},
): Pose => {
  const [pelvis, loins, chest, girdle, neck] = LEAD.map(d => {
    const [curl, side] = bowed(keys, e + d);
    const [c, s] = also?.(e + d) ?? [0, 0];
    return [(curl + c) * w, (side + s) * w];
  });
  const q: Pose = { ...pose, rot: pose.rot.slice() };
  if (shift) {
    q.hips = add(q.hips, shift);
  }
  const bend = (j: number, pitch: number, roll: number) =>
    (q.rot[j] = mul(q.rot[j], mul(axis(Z, roll), axis(X, pitch))));
  bend(J.PELVIS, 0.45 * pelvis[0], -0.35 * pelvis[1]);
  bend(J.SPINE, -0.55 * loins[0] + 0.3 * breath, 0.6 * loins[1]);
  bend(J.CHEST, -0.5 * chest[0] + breath, 0.55 * chest[1]);
  bend(J.NECK, nod * (neck[0] > 0 ? 0.45 : 0.6) * neck[0] - breath, -0.6 * neck[1]);
  if (twist) {
    for (const [j, k] of [
      [J.SPINE, 0.45],
      [J.CHEST, 0.55],
      [J.NECK, -0.7],
    ]) {
      q.rot[j] = mul(q.rot[j], axis(Y, k * twist * w));
    }
  }
  for (const [sd, j] of [
    [-1, J.ARM_L],
    [1, J.ARM_R],
  ]) {
    const c = j - 1;
    if (raise) {
      const own = q.rot[c];
      shrug(q, was, j, was.pos[j + 2]);
      q.rot[c] = slerp(own, q.rot[c], w);
    }
    // The shoulders forward round a rounded back, together behind an arched one, up with a breath.
    q.rot[c] = mul(q.rot[c], mul(axis(Y, sd * 0.3 * girdle[0]), axis(Z, sd * breath)));
  }
  const s = solve(q);
  for (const [j, straight] of LIMBS) {
    const arm = j < J.THIGH_L;
    const [a, m, b] = [was.pos[j], was.pos[j + 1], was.pos[j + 2]];
    const out = sub(m, add(a, b).map(v => v / 2) as Vec3);
    const to =
      arm && grip
        ? add(add(was.pos[J.HAND_R], grip[1]), turn(grip[0], sub(b, was.pos[J.HAND_R])))
        : add(b, (move?.get(j) ?? [0, 0, 0]).map(v => v * w) as Vec3);
    s.rot[j + 2] = arm && grip ? mul(grip[0], was.rot[j + 2]) : was.rot[j + 2];
    reach(q, s, j, to, length(out) > 0.02 ? out : turn(axis(Y, pose.yaw), straight), true);
  }
  return q;
};
