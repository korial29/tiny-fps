// The ninja's arms with his kusarigama (the user, 2026-12-03), in his own view and as the others see
// him: the sickle in the right fist, the chain in the left. The left arm does the chain's work (the
// whirl, the throw); the right one keeps the sickle up and ready, and only joins it to haul. The two
// arms are posed apart, so that a cut of the sickle can take the right one alone.
import { cross } from '../../body/fingers';
import { add, mix } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, slerp, solve, turn as spin } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { TAU } from '../../../shared/physics';
import type { Beat } from './beat';
import { channel, grasp } from './wrist';
import type { Wrist } from './wrist';

const NONE: Vec3 = [0, 0, 0];

/** A hold in the eye's space (right, up, forward, m): where the fist closes, where the elbow goes, and the wrist's turns, radians. */
interface Hold {
  at: Vec3;
  pole: Vec3;
  wrist: Wrist;
}

interface Hands {
  rest: Hold;
  whirl: Hold;
  cast: Hold;
  haul: Hold;
}

/** The sickle's cut: raised, through the foe, swept out. */
type Cut = [Hold, Hold, Hold];

/** Both arms of a view, [left, right], the right one's cut, and the right one swinging the sickle on its chain. */
export type Holds = [Hands, Hands, Cut, Hold];

/** His own view: low in the two corners, the blade across the lower right. */
export const OWN_HOLDS: Holds = [
  {
    rest: { at: [-0.2, -0.168, 0.43], pole: [-0.45, -0.88, -0.2], wrist: [1.1, -0.25, -0.25] },
    whirl: { at: [-0.16, -0.195, 0.43], pole: [-0.35, -0.88, -0.1], wrist: [1.05, -0.25, -0.25] },
    cast: { at: [-0.14, -0.195, 0.44], pole: [-0.2, -0.88, -0.1], wrist: [0.8, -0.2, -0.3] },
    haul: { at: [-0.11, -0.195, 0.42], pole: [0, -0.88, -0.2], wrist: [0.6, -0.15, -0.35] },
  },
  {
    rest: { at: [0.23, -0.28, 0.42], pole: [0.45, -0.88, -0.17], wrist: [-0.7, 0.07, -0.35] },
    whirl: { at: [0.24, -0.29, 0.4], pole: [0.4, -0.88, -0.18], wrist: [-0.7, 0.05, -0.35] },
    cast: { at: [0.25, -0.3, 0.38], pole: [0.35, -0.88, -0.2], wrist: [-0.7, 0.04, -0.35] },
    haul: { at: [0.08, -0.22, 0.41], pole: [0, -0.88, -0.4], wrist: [-0.54, 0.4, -0.35] },
  },
  [
    { at: [0.3, 0.02, 0.4], pole: [0.48, -0.88, -0.22], wrist: [-0.9, 0.15, -0.35] },
    { at: [0.1, -0.13, 0.48], pole: [0.6, -0.88, -0.3], wrist: [-0.5, 0, -0.35] },
    { at: [-0.02, -0.27, 0.43], pole: [0.1, -0.88, -0.4], wrist: [0.6, -0.5, -0.35] },
  ],
  { at: [0.24, -0.215, 0.42], pole: [0.44, -0.88, -0.32], wrist: [-0.62, 0.1, -0.35] },
];

/** As the others see him: wider, from his eye along his look. */
export const SEEN_HOLDS: Holds = [
  {
    rest: { at: [-0.24, -0.4, 0.28], pole: [-0.2, -0.88, -0.27], wrist: [0.73, -0.3, -0.35] },
    whirl: { at: [-0.34, 0.06, 0.22], pole: [-0.6, -0.6, 0.1], wrist: [0.9, -0.3, -0.2] },
    cast: { at: [-0.1, -0.16, 0.5], pole: [-0.47, -0.88, 0.1], wrist: [0.3, -0.4, -0.35] },
    haul: { at: [-0.08, -0.3, 0.42], pole: [-0.6, -0.88, 0.1], wrist: [0, -0.2, -0.35] },
  },
  {
    rest: { at: [0.27, -0.4, 0.26], pole: [0.1, -0.88, -0.08], wrist: [-0.24, -0.1, -0.25] },
    whirl: { at: [0.28, -0.42, 0.2], pole: [0.1, -0.88, -0.08], wrist: [-0.24, -0.1, -0.25] },
    cast: { at: [0.3, -0.42, 0.1], pole: [0.1, -0.88, -0.2], wrist: [-0.24, -0.1, -0.25] },
    haul: { at: [0.12, -0.36, 0.28], pole: [0, -0.88, -0.2], wrist: [-0.08, 0.1, -0.25] },
  },
  [
    { at: [0.42, 0.18, 0.1], pole: [0.9, -0.4, 0], wrist: [-0.8, 0.2, -0.35] },
    { at: [0.14, -0.12, 0.48], pole: [1, -0.88, -0.5], wrist: [-0.6, 0, -0.35] },
    { at: [-0.16, -0.4, 0.36], pole: [0.65, -0.88, 0], wrist: [0, 0.1, -0.35] },
  ],
  { at: [0.26, 0.2, 0.2], pole: [1, -0.5, -0.2], wrist: [-0.8, 0.4, -0.3] },
];

/** The pull, hand over hand: pulls a second and how far each fist goes along the chain (m). */
const TUG = { rate: 3.2, by: 0.07 };
/** Hanging against a wall: both fists (left, right) up (m) and nearer to him by this share, the sickle's less: at his eye it would fill the view. */
const HANG = { up: [0.12, 0.04], near: [0.45, 0.15] };
/** The left fist's own small circle as it whirls the weight (m). */
const STIR = 0.025;
/** How far ahead of its shoulder his own left fist is at most (m), not throwing: crouched, the straight arm filled the view. */
const REACH = 0.54;
/** The right fist's as it swings the sickle. */
const SWING = 0.045;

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
  const to = (a: Hold, c: Hold, k: number): Hold => (k < 0.001 ? a : sum([a, c], [1 - k, k]));
  const held = to(to(to(h.rest, h.whirl, b.whirl), h.cast, b.cast), h.haul, b.haul);
  return cut && reap ? to(to(held, along(cut, b.sweep), b.cut), reap, b.reap) : held;
};

/** The way the weight is held from the left fist in the eye's space: round it, the circle tipped out so that he sees it. */
export const whirled = (spinBy: number): Vec3 => {
  const [s, c] = [Math.sin(spinBy), Math.cos(spinBy)];
  // Straight down at 0, then back, over the top and forward.
  return [-0.45 * -s, -c, -0.89 * s];
};

/**
 * How far the blade is turned in the fist from the knuckles toward the palm, radians: the wrist
 * straight, it lies across the view.
 */
const TOE = 0.6;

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
  if (take < 0.002) {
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
      h.at[0] + sway[i][0] + stir * Math.sin(round) * 0.5,
      h.at[1] + sway[i][1] - stir * Math.cos(round) + b.hang * HANG.up[i],
      h.at[2] * (1 - b.hang * HANG.near[i]) + sway[i][2] + tug - stir * Math.sin(round),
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
