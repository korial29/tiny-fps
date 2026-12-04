// The ninja's arms with his kusarigama (the user, 2026-12-03), in his own view and as the others see
// him: the sickle in the right fist, the chain in the left. The left arm does the chain's work (the
// whirl, the throw); the right one keeps the sickle up and ready, and only joins it to haul. The two
// arms are posed apart, so that a cut of the sickle can take the right one alone.
import { FIST } from '../../body/reach';
import { wield } from '../../body/wield';
import { LEAN } from '../grip';
import { add, mix, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, slerp, solve, turn as spin } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { TAU } from '../../../shared/physics';
import type { Beat } from './beat';

/** A hold in the eye's space (right, up, forward, m): where the fist closes, the handle's way out of its thumb's side, the fingers' way from the wrist and where the elbow goes. */
interface Hold {
  at: Vec3;
  g: Vec3;
  fing: Vec3;
  pole: Vec3;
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

const DOWN_L: Vec3 = [-0.6, -1, -0.2];
const DOWN_R: Vec3 = [0.6, -1, -0.3];

/** His own view's left elbow: right under the fist, so that the forearm comes up from the bottom edge and little of its plate shows. */
const UNDER: Vec3 = [0.6, -1, 0.1];

/** His own view: low in the two corners, the blade across the lower right. */
export const OWN_HOLDS: Holds = [
  {
    rest: {
      at: [-0.2, -0.165, 0.49],
      g: [0.1, 1, 0.1],
      fing: [0.3, 0.75, 0.6],
      pole: [-0.15, -1, 0.1],
    },
    whirl: { at: [-0.16, -0.18, 0.5], g: [0.1, 0.5, 0.9], fing: [0.2, 0.95, 0.4], pole: UNDER },
    cast: { at: [-0.15, -0.17, 0.56], g: [0.1, 0.3, 1], fing: [0.15, 1, 0.35], pole: UNDER },
    haul: { at: [-0.1, -0.18, 0.5], g: [0.05, 0.1, 1], fing: [0.2, 1, 0.3], pole: UNDER },
  },
  {
    rest: { at: [0.23, -0.28, 0.42], g: [0.28, 0.8, 0.52], fing: [-0.7, 0.1, 0.65], pole: DOWN_R },
    whirl: { at: [0.24, -0.29, 0.4], g: [0.32, 0.8, 0.45], fing: [-0.7, 0.1, 0.65], pole: DOWN_R },
    cast: { at: [0.25, -0.3, 0.38], g: [0.36, 0.8, 0.38], fing: [-0.7, 0.1, 0.65], pole: DOWN_R },
    haul: {
      at: [0.06, -0.2, 0.41],
      g: [0.85, 0.45, 0.25],
      fing: [-0.35, 0.35, 0.85],
      pole: DOWN_R,
    },
  },
  [
    { at: [0.3, 0.02, 0.4], g: [0.45, 0.85, 0], fing: [-0.75, 0.2, 0.6], pole: DOWN_R },
    { at: [0.08, -0.13, 0.5], g: [-0.1, 0.6, 0.8], fing: [-0.75, 0, 0.55], pole: [0.3, -1, 0] },
    { at: [-0.02, -0.29, 0.43], g: [-0.75, 0.35, 0.55], fing: [-0.6, -0.4, 0.2], pole: DOWN_R },
  ],
  { at: [0.25, -0.17, 0.46], g: [0.1, 0.95, 0.3], fing: [-0.6, 0.15, 0.75], pole: DOWN_R },
];

/** As the others see him: wider, from his eye along his look. */
export const SEEN_HOLDS: Holds = [
  {
    rest: { at: [-0.26, -0.42, 0.3], g: [0, 1, 0.1], fing: [0.45, 0, 0.9], pole: DOWN_L },
    whirl: { at: [-0.34, 0.06, 0.22], g: [0.1, 1, 0], fing: [0.3, 0.5, 0.8], pole: [-1, -0.6, 0] },
    cast: { at: [-0.08, -0.14, 0.6], g: [0.1, 0.2, 1], fing: [0.5, 0.1, 0.8], pole: DOWN_L },
    haul: { at: [-0.06, -0.32, 0.48], g: [0, 0, 1], fing: [0.7, 0.2, 0.6], pole: DOWN_L },
  },
  {
    rest: { at: [0.27, -0.4, 0.26], g: [0.25, 0.9, 0.3], fing: [-0.3, 0, 0.95], pole: DOWN_R },
    whirl: { at: [0.28, -0.42, 0.2], g: [0.3, 0.9, 0.2], fing: [-0.3, 0, 0.95], pole: DOWN_R },
    cast: { at: [0.3, -0.42, 0.1], g: [0.3, 0.9, 0.2], fing: [-0.3, 0, 0.95], pole: DOWN_R },
    haul: { at: [0.1, -0.36, 0.28], g: [0.2, 0.9, 0.3], fing: [-0.4, 0.1, 0.9], pole: DOWN_R },
  },
  [
    { at: [0.42, 0.18, 0.1], g: [0.3, 0.9, -0.3], fing: [-0.5, 0.2, 0.8], pole: [1, -0.4, -0.3] },
    { at: [0.12, -0.12, 0.6], g: [-0.2, 0.6, 0.8], fing: [-0.8, -0.2, 0.5], pole: DOWN_R },
    { at: [-0.2, -0.42, 0.4], g: [-0.8, 0.2, 0.5], fing: [-0.6, -0.5, 0.2], pole: DOWN_R },
  ],
  { at: [0.26, 0.2, 0.2], g: [-0.1, 1, 0], fing: [-0.3, 0.5, 0.8], pole: [1, -0.6, 0] },
];

/** The pull, hand over hand: pulls a second and how far each fist goes along the chain (m). */
const TUG = { rate: 3.2, by: 0.07 };
/** The left fist's own small circle as it whirls the weight (m). */
const STIR = 0.025;
/** The right fist's as it swings the sickle. */
const SWING = 0.06;

/** The three holds of a cut, by how much of each: more than all of one, less than none of another between them. */
const along = ([a, c, d]: Cut, k: number): Hold => {
  // The curve through all three: the first at 0, the second halfway, the third at 1.
  const w = [(1 - k) * (1 - 2 * k), 4 * k * (1 - k), k * (2 * k - 1)];
  const of = (x: Vec3, y: Vec3, z: Vec3) =>
    x.map((v, i) => v * w[0] + y[i] * w[1] + z[i] * w[2]) as Vec3;
  return {
    at: of(a.at, c.at, d.at),
    g: of(unit(a.g), unit(c.g), unit(d.g)),
    fing: of(unit(a.fing), unit(c.fing), unit(d.fing)),
    pole: of(a.pole, c.pole, d.pole),
  };
};

const blend = (h: Hands, b: Beat, cut?: Cut, reap?: Hold): Hold => {
  const to = (a: Hold, c: Hold, k: number): Hold =>
    k < 0.001
      ? a
      : {
          at: mix(a.at, c.at, k),
          g: mix(unit(a.g), unit(c.g), k),
          fing: mix(unit(a.fing), unit(c.fing), k),
          pole: mix(a.pole, c.pole, k),
        };
  const held = to(to(to(h.rest, h.whirl, b.whirl), h.cast, b.cast), h.haul, b.haul);
  return cut && reap ? to(to(held, along(cut, b.sweep), b.cut), reap, b.reap) : held;
};

/** The way the weight is held from the left fist in the eye's space: round it, the circle tipped out so that he sees it. */
export const whirled = (spinBy: number): Vec3 => {
  const [s, c] = [Math.sin(spinBy), Math.cos(spinBy)];
  // Straight down at 0, then back, over the top and forward.
  return [-0.45 * -s, -c, -0.89 * s];
};

/** Where a fist closes, for a hand at `pos` turned by `q`. */
export const fistOf = (pos: Vec3, q: Quat, left: boolean): Vec3 => {
  const [fing, back] = [spin(q, [0, -1, 0]), spin(q, [left ? -1 : 1, 0, 0])];
  return [0, 1, 2].map(i => pos[i] + fing[i] * FIST[0] - back[i] * FIST[1]) as Vec3;
};

/** The right fist's frame [right, up, forward] for the sickle: forward up its shaft, right out along its blade. */
export const shaftOf = (q: Quat): [Vec3, Vec3, Vec3] => {
  const [back, fing, th] = [spin(q, [1, 0, 0]), spin(q, [0, -1, 0]), spin(q, [0, 0, -1])];
  const [s, c] = [Math.sin(LEAN), Math.cos(LEAN)];
  const f = unit(add(mix([0, 0, 0], th, c), mix([0, 0, 0], fing, s)));
  return [unit(add(mix([0, 0, 0], fing, c), mix([0, 0, 0], th, -s))), back, f];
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
  const [s, c] = [Math.sin(LEAN), Math.cos(LEAN)];
  for (const i of [0, 1] as const) {
    const h = i ? blend(holds[1], b, holds[2], holds[3]) : blend(holds[0], b);
    const arm = i ? J.ARM_R : J.ARM_L;
    const tug = b.haul * (i ? 1 - b.cut : 1) * TUG.by * Math.sin(TAU * (TUG.rate * clock + i / 2));
    const stir = i ? SWING * b.reap : STIR * b.whirl;
    const round = i ? b.round : b.spin;
    const at: Vec3 = [
      h.at[0] + sway[i][0] + stir * Math.sin(round) * 0.5,
      h.at[1] + sway[i][1] - stir * Math.cos(round),
      h.at[2] + sway[i][2] + tug - stir * Math.sin(round),
    ];
    wield(
      held,
      solve(held),
      arm,
      add(eye, turn(at)),
      turn(unit(h.g)),
      turn(h.pole),
      turn(unit(h.fing)),
      FIST,
      [s, c],
    );
  }
  for (const arm of [J.ARM_L, J.ARM_R]) {
    for (const j of [arm - 1, arm, arm + 1, arm + 2]) {
      q.rot[j] = slerp(q.rot[j], held.rot[j], take);
    }
  }
};
