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
import {
  BACK,
  DRAG,
  DRIFT,
  EYES_PITCH,
  EYES_YAW,
  FOLD,
  FREE_LEFT,
  FRONT,
  KNEE_UP,
  LEAD,
  LEAN,
  NOD,
  OWN_LEFT,
  STANCE,
  STRIDES,
  SWING,
  TIP,
  TOSS,
  TURN,
  UNTAKEN,
  WEIGH,
  WEIGHED,
  WEIGHT,
} from './data';
import { AT } from '../motion';
import type { Throw } from '../throw';

/** The time of the curves above, a shorter wind-up (the smoke bomb's) going through theirs faster. */
const clockOf = ({ since, motion: { release: r } }: Throw) =>
  since < r ? (since / r - 1) * AT.BOMB : since - r;

/** The body in the throw `th`, `k` of the way; `speed` how fast he moves: he steps into it only as he stands. */
export const throwBody = (pose: Pose, th: Throw, k: number, speed: number): Pose => {
  const w = th.w * k;
  if (w < UNTAKEN) {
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
  const nod = NOD * at(LEAD.head);
  for (const j of [J.NECK, J.HEAD]) {
    const back = mul(axis([1, 0, 0], -pitch * EYES_PITCH - nod), axis([0, 1, 0], -yaw * EYES_YAW));
    q.rot[j] = mul(back, q.rot[j]);
  }
  const [x, y, z] = flow(WEIGHT, t);
  const far = w * (WEIGHED[0] + WEIGHED[1] * Math.max(0, 1 - speed / STRIDES));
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
    reach(q, moved, j, [to[0], o[1] + plant * Math.max(0, up), to[1]], [f[0], KNEE_UP, f[2]]);
    soles.push([j, plant * tip]);
  }
  const now = solve(q);
  for (const [j, tip] of soles) {
    q.rot[j + 2] = mul(inv(now.rot[j + 1]), mul(was.rot[j + 2], axis([1, 0, 0], -tip)));
  }
  return q;
};

const off = (keys: Beat[], th: Throw): Vec3 =>
  flow(keys, clockOf(th)).map(v => v * th.w * effort(th)) as Vec3;

/** The underhand toss takes the body less. */
export const effort = (th: Throw) => (th.motion.release == AT.SMOKE ? TOSS : 1);
/** The others' view of it, `t` the runner's clock (s): at rest it drifts a little, with his breath. */
export const balance = (th: Throw | undefined, t: number): Vec3 => {
  const [x, y, z] = th ? off(FREE_LEFT, th) : [0, 0, 0];
  const s = (hz: number, o: number) => Math.sin(2 * Math.PI * hz * t + o);
  const [dx, dy, dz] = DRIFT;
  return [x + dx[0] * s(dx[1], dx[2]), y + dy[0] * s(dy[1], dy[2]), z + dz[0] * s(dz[1], dz[2])];
};
/** The own view's. */
export const ownBalance = (th: Throw): Vec3 => off(OWN_LEFT, th);

/**
 * At rest the bomb hangs in the hand: `q`'s right arm swings a little under its weight, the forearm
 * after the upper arm, and the shoulder gives with each breath. `t` the runner's clock (s).
 */
export const weigh = (q: Pose, t: number, k: number) => {
  const s = (hz: number, o: number) => Math.sin(2 * Math.PI * hz * t + o) * k;
  const { droop, give, swing, sway, bend, fore } = WEIGH;
  const wave = ([a, hz, o]: number[]) => a * s(hz, o);
  q.rot[J.ARM_R - 1] = mul(axis([0, 0, 1], -droop * k + wave(give)), q.rot[J.ARM_R - 1]);
  q.rot[J.ARM_R] = mul(
    mul(axis([1, 0, 0], wave(swing)), axis([0, 0, 1], wave(sway))),
    q.rot[J.ARM_R],
  );
  q.rot[J.ARM_R + 1] = mul(q.rot[J.ARM_R + 1], axis([1, 0, 0], bend * k + wave(fore)));
};
