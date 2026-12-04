// The whole body in the throw of a bomb, as the others see it: the weight sinks on the back leg and
// the trunk coils over it while the front foot steps out; then the hips drive, and the chest and the
// head come through after them, each later than the last; the weight lands on the front leg, the
// trunk folds over it, swings back past its rest and settles while the hand fetches the next bomb.
// The arms are throwArm()'s and freeLeft()'s. Times are seconds from the release.
import { reach } from '../../body/reach';
import { inv } from '../../body/constants';
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, solve } from '../../rig';
import type { Pose } from '../../rig';
import { flow } from './flow';
import type { Beat } from './flow';
import { AT } from '../motion';
import type { Throw } from '../throw';

/** The coil (-1) and the follow-through (1). */
const SWING: Beat[] = [
  [-0.333, 0],
  [-0.2, -0.72],
  [-0.1, -1],
  [0, 0.25],
  [0.09, 1],
  [0.19, 0.85],
  [0.33, 0.12],
  [0.43, -0.16],
  [0.55, 0.04],
  [0.66, 0],
];
/** Where the weight takes the hips: right, up, ahead (m). */
const WEIGHT: Beat[] = [
  [-0.333, 0, 0, 0],
  [-0.22, 0.05, -0.07, -0.09],
  [-0.12, 0.05, -0.1, -0.11],
  [-0.02, 0, -0.07, 0.06],
  [0.08, -0.04, -0.11, 0.2],
  [0.18, -0.05, -0.14, 0.21],
  [0.34, 0.01, -0.06, 0.04],
  [0.46, 0.02, -0.01, -0.02],
  [0.66, 0, 0, 0],
];
/**
 * The feet: how far each has gone to its place in the throw (STANCE), its height (m) and its sole's
 * pitch (radians). The back one is set first, then the front one strides; the back heel comes up as
 * the weight leaves it, and they go back one after the other.
 */
const FRONT: Beat[] = [
  [-0.27, 0, 0, 0],
  [-0.2, 0.15, 0.1, 0.2],
  [-0.11, 0.65, 0.1, -0.2],
  [-0.03, 1, 0, 0],
  [0.26, 1, 0, 0],
  [0.34, 0.6, 0.06, 0.2],
  [0.43, 0, 0, 0],
];
const BACK: Beat[] = [
  [-0.333, 0, 0, 0],
  [-0.28, 0.5, 0.04, 0.1],
  [-0.22, 1, 0, 0],
  [-0.06, 1, 0, 0.1],
  [0.06, 1, 0.08, 0.6],
  [0.18, 1, 0.09, 0.7],
  [0.32, 1, 0, 0.1],
  [0.43, 0.9, 0.01, 0.1],
  [0.52, 0.4, 0.04, 0.1],
  [0.6, 0, 0, 0],
];
/** Where the feet stand in the throw, from under the hips: to the right and ahead (m). */
const STANCE = { front: [-0.12, 0.36], back: [0.13, -0.2] };
/** The lean to the pouch at the right hip. */
const LEAN: Beat[] = [
  [0.14, 0],
  [0.34, 0.15],
  [0.43, 0.13],
  [0.62, 0],
];
/** How long each joint comes before (hips) or after (chest, head) the swing, seconds. */
const LEAD = { hips: 0.04, spine: 0.015, chest: -0.012, head: -0.05 };
/** How much later still the late ones are by the end of the settle. */
const DRAG = 2.5;
/** How far each turns about the body's up and folds forward, coiled and through (radians). */
const TURN = { hips: [0.5, 0.36], spine: [0.22, 0.2], chest: [0.42, 0.34] };
const FOLD = { hips: [-0.04, 0.16], spine: [0.1, 0.24], chest: [0.16, 0.28] };
/** How far the chest tips over the side the weight is on (radians). */
const TIP = 0.12;
/** The time of the curves above, a shorter wind-up (the smoke bomb's) going through theirs faster. */
const clockOf = ({ since, motion: { release: r } }: Throw) =>
  since < r ? (since / r - 1) * AT.BOMB : since - r;

/** The speed from which his legs keep their stride through a throw (m/s). */
const STRIDES = 3;

/** The body in the throw `th`, `k` of the way; `speed` how fast he moves: he steps into it only as he stands. */
export const throwBody = (pose: Pose, th: Throw, k: number, speed: number): Pose => {
  const w = th.w * k;
  if (w < 0.002) {
    return pose;
  }
  const t = clockOf(th);
  const at = (lead: number) =>
    w * flow(SWING, t + lead * (lead < 0 && t > 0 ? 1 + DRAG * t : 1))[0];
  const side = (c: number, [back, through]: number[]) => c * (c < 0 ? back : through);
  const lean = w * flow(LEAN, t)[0];
  const plant = w * Math.max(0, 1 - speed / STRIDES);
  const q: Pose = { ...pose, rot: pose.rot.slice() };
  const was = solve(q);
  let [yaw, pitch] = [0, 0];
  // Turned away (right) coiled, left through; folded back, then forward: a forward fold is down -x.
  const bend = (j: number, c: number, turn: number[], fold: number[], roll: number) => {
    const [y, p] = [side(c, turn), -side(c, fold)];
    [yaw, pitch] = [yaw + y, pitch + p];
    const r = mul(axis([0, 1, 0], y), mul(axis([1, 0, 0], p), axis([0, 0, 1], roll)));
    q.rot[j] = mul(r, q.rot[j]);
  };
  bend(J.PELVIS, at(LEAD.hips), TURN.hips, FOLD.hips, 0);
  bend(J.SPINE, at(LEAD.spine), TURN.spine, FOLD.spine, -lean);
  const c = at(LEAD.chest);
  bend(J.CHEST, c, TURN.chest, FOLD.chest, c * TIP - lean);
  // The eyes stay on the mark; the head nods through after the chest.
  const nod = 0.12 * at(LEAD.head);
  for (const j of [J.NECK, J.HEAD]) {
    const back = mul(axis([1, 0, 0], -pitch * 0.42 - nod), axis([0, 1, 0], -yaw * 0.45));
    q.rot[j] = mul(back, q.rot[j]);
  }
  const [x, y, z] = flow(WEIGHT, t);
  const far = w * (0.35 + 0.65 * Math.max(0, 1 - speed / STRIDES));
  q.hips = [q.hips[0] + x * far, q.hips[1] + y * far, q.hips[2] - z * far];
  // The feet where they were, but for the step he takes into it.
  const moved = solve(q);
  const [r, , f] = basis(q.yaw, 0);
  const soles: [number, number][] = [];
  for (const [j, keys, [out, ahead]] of [
    [J.THIGH_L, FRONT, STANCE.front],
    [J.THIGH_R, BACK, STANCE.back],
  ] as const) {
    const [gone, up, tip] = flow(keys, t);
    const [o, under] = [was.pos[j + 2], was.pos[J.PELVIS]];
    const go = plant * Math.min(1, Math.max(0, gone));
    const to = [0, 2].map(i => o[i] + go * (under[i] + out * r[i] + ahead * f[i] - o[i]));
    reach(q, moved, j, [to[0], o[1] + plant * Math.max(0, up), to[1]], [f[0], 0.3, f[2]]);
    soles.push([j, plant * tip]);
  }
  const now = solve(q);
  for (const [j, tip] of soles) {
    q.rot[j + 2] = mul(inv(now.rot[j + 1]), mul(was.rot[j + 2], axis([1, 0, 0], -tip)));
  }
  return q;
};

/** The left hand through a throw, off its place at rest (right, up, ahead; m), as the others see it. */
const FREE: Beat[] = [
  [-0.333, 0, 0, 0],
  [-0.22, -0.06, 0.3, 0.2],
  [-0.1, -0.04, 0.6, 0.38],
  [-0.01, -0.2, 0.42, 0.2],
  [0.08, -0.26, 0.14, -0.1],
  [0.18, -0.22, 0.06, -0.28],
  [0.33, -0.1, 0.04, -0.06],
  [0.45, 0.02, 0.05, 0.08],
  [0.56, 0.01, -0.01, 0.01],
  [0.66, 0, 0, 0],
];
/** The same in his own view (camera space): up ahead to balance the cocked arm, then drawn in and down. */
const OWN: Beat[] = [
  [-0.333, 0, 0, 0],
  [-0.21, 0.02, 0.06, 0.07],
  [-0.1, 0.04, 0.14, 0.14],
  [-0.01, -0.03, 0.05, 0.05],
  [0.09, -0.06, -0.06, -0.04],
  [0.2, -0.05, -0.075, -0.05],
  [0.36, 0.005, -0.01, 0],
  [0.46, 0.01, 0.018, 0.015],
  [0.57, 0, -0.005, 0],
  [0.66, 0, 0, 0],
];
const off = (keys: Beat[], th: Throw): Vec3 =>
  flow(keys, clockOf(th)).map(v => v * th.w * effort(th)) as Vec3;

/** The underhand toss takes the body less. */
export const effort = (th: Throw) => (th.motion.release == AT.SMOKE ? 0.65 : 1);
/** The others' view of it, `t` the runner's clock (s): at rest it drifts a little, with his breath. */
export const balance = (th: Throw | undefined, t: number): Vec3 => {
  const [x, y, z] = th ? off(FREE, th) : [0, 0, 0];
  const s = (hz: number, o: number) => Math.sin(2 * Math.PI * hz * t + o);
  return [x + 0.015 * s(0.19, 2), y + 0.01 * s(0.25, 0.6), z + 0.02 * s(0.31, 1.1)];
};
/** The own view's. */
export const ownBalance = (th: Throw): Vec3 => off(OWN, th);

/**
 * At rest the bomb hangs in the hand: `q`'s right arm swings a little under its weight, the forearm
 * after the upper arm, and the shoulder gives with each breath. `t` the runner's clock (s).
 */
export const weigh = (q: Pose, t: number, k: number) => {
  const s = (hz: number, o: number) => Math.sin(2 * Math.PI * hz * t + o) * k;
  q.rot[J.ARM_R - 1] = mul(axis([0, 0, 1], -0.03 * k + 0.012 * s(0.25, 0)), q.rot[J.ARM_R - 1]);
  q.rot[J.ARM_R] = mul(
    mul(axis([1, 0, 0], 0.06 * s(0.43, 0)), axis([0, 0, 1], 0.025 * s(0.29, 1))),
    q.rot[J.ARM_R],
  );
  q.rot[J.ARM_R + 1] = mul(q.rot[J.ARM_R + 1], axis([1, 0, 0], 0.12 * k + 0.08 * s(0.43, -0.9)));
};
