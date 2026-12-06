// The ninja's arms with his kusarigama (the user, 2026-12-03), in his own view and as the others see
// him: the sickle in the right fist, the chain in the left. The left arm does the chain's work (the
// whirl, the throw); the right one keeps the sickle up and ready, and only joins it to haul. The two
// arms are posed apart, so that a cut of the sickle can take the right one alone.
import { add, cross, mix } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, slerp, solve, turn as spin } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { TAU } from '../../../shared/physics';
import type { Beat } from './beat';
import { channel, grasp } from './wrist';
import {
  ACROSS,
  OWN_HOLDS,
  REACH,
  STIR,
  SWING,
  TIPPED,
  TOE,
  TUG,
  UNBLENDED,
  UNTAKEN,
  WALL_UP,
  WALL_NEAR,
} from './data';
import type { Cut, Hands, Hold, Holds } from './data';

export { OWN_HOLDS, SEEN_HOLDS } from './data';
export type { Holds } from './data';

const NONE: Vec3 = [0, 0, 0];

/** The holds `hs` by how much of each. */
const sum = (hs: Hold[], w: number[]): Hold => {
  const of = (k: keyof Hold) =>
    [0, 1, 2].map(i => hs.reduce((v, h, n) => v + h[k][i] * w[n], 0)) as Vec3;
  return { at: of('at'), pole: of('pole'), wrist: of('wrist') };
};

/** The three holds of a cut: the curve through all of them, the first at 0, the second halfway, the third at 1. */
const along = (c: Cut, k: number): Hold =>
  sum(c, [(1 - k) * (1 - 2 * k), 4 * k * (1 - k), k * (2 * k - 1)]);

const blend = (h: Hands, b: Beat, cut?: Cut, reap?: Hold): Hold => {
  const to = (a: Hold, c: Hold, k: number): Hold => (k < UNBLENDED ? a : sum([a, c], [1 - k, k]));
  const held = to(to(to(h.rest, h.whirl, b.whirl), h.cast, b.cast), h.haul, b.haul);
  return cut && reap ? to(to(held, along(cut, b.sweep), b.cut), reap, b.reap) : held;
};

/** The way the weight is held from the left fist in the eye's space: round it, the circle tipped out so that he sees it. */
export const whirled = (spinBy: number): Vec3 => {
  const [s, c] = [Math.sin(spinBy), Math.cos(spinBy)];
  // Straight down at 0, then back, over the top and forward.
  return [TIPPED[0] * -s, -c, TIPPED[1] * s];
};

/** The right fist's frame [right, up, forward] for the sickle: forward up its shaft, right out along its blade. */
export const shaftOf = (q: Quat): [Vec3, Vec3, Vec3] => {
  const [, f] = channel(NONE, q, false);
  const back = spin(q, [1, 0, 0]);
  const fing = cross(f, back);
  const [s, c] = [Math.sin(TOE), Math.cos(TOE)];
  const r = add(mix(NONE, fing, c), mix(NONE, back, -s));
  return [r, cross(r, f), f];
};

/**
 * Puts both arms of `q` on the kusarigama, `take` of the way, at the beat `b` of `holds`: from `eye`,
 * whose space `turn` maps to the world. `sway` moves each fist (left, right; m) and `clock` runs the
 * pull, in seconds.
 */
export const hookArms = (
  q: Pose,
  holds: Holds,
  b: Beat,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  take: number,
  clock: number,
  sway: [Vec3, Vec3],
) => {
  if (take < UNTAKEN) {
    return;
  }
  const held = { ...q, rot: q.rot.slice() };
  const joints = solve(held);
  for (const i of [0, 1] as const) {
    const h = i ? blend(holds[1], b, holds[2], holds[3]) : blend(holds[0], b);
    const arm = i ? J.ARM_R : J.ARM_L;
    const tug =
      (1 - b.hang) *
      b.haul *
      (i ? 1 - b.cut : 1) *
      TUG.by *
      Math.sin(TAU * (TUG.rate * clock + i / 2));
    const stir = i ? SWING * b.reap : STIR * b.whirl * (1 - b.cast);
    const round = i ? b.round : b.spin;
    const at: Vec3 = [
      h.at[0] + sway[i][0] + stir * Math.sin(round) * ACROSS,
      h.at[1] + sway[i][1] - stir * Math.cos(round) + b.hang * WALL_UP[i],
      h.at[2] * (1 - b.hang * WALL_NEAR[i]) + sway[i][2] + tug - stir * Math.sin(round),
    ];
    if (!i && holds === OWN_HOLDS) {
      const [s, ahead] = [joints.pos[arm], turn([0, 0, 1])];
      const back = [0, 1, 2].reduce((v, n) => v + (s[n] - eye[n]) * ahead[n], 0);
      at[2] -= Math.max(0, at[2] - back - REACH) * (1 - Math.max(b.cast, b.haul));
    }
    grasp(held, joints, arm, add(eye, turn(at)), turn(h.pole), h.wrist);
  }
  for (const arm of [J.ARM_L, J.ARM_R]) {
    for (const j of [arm, arm + 1, arm + 2]) {
      q.rot[j] = slerp(q.rot[j], held.rot[j], take);
    }
  }
};
