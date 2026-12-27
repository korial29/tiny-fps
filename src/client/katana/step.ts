// A standing swordsman's legs under his cuts (the user, 2026-12-26: realistic kenjutsu): the hips
// push off first and the front foot steps in, landing with the blade; the back one is drawn up after
// it, and both go back as he comes back to his guard.
import { inv } from '../body/constants';
import { reach } from '../body/reach';
import { CUT } from '../../shared/types';
import { clamp } from '../../shared/maths/clamp';
import { add } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, solve, turn } from '../rig';
import type { Pose } from '../rig';
import { vary } from './flow';
import type { Flow, Link } from './flow';
import { along, strikeAt, tracks } from './keys';

/**
 * Keys of [share, the hips' way ahead, down and to the right, the right foot's way ahead and up, the
 * left one's], metres off where the stance has them; all 0 in the guard. `side`: the way the weight
 * goes with the blade (1 to his right).
 */
const across = (s: number, side: number, deep: number) => [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0.1, -0.022, 0.022, -0.022 * side, 0.01, 0.018, 0, 0.004],
  [0.2, -0.008, 0.034, -0.026 * side, 0.055, 0.045, 0, 0.006],
  [0.27, 0.022, 0.036, -0.014 * side, 0.115 * deep, 0.05, 0.004, 0.01],
  [s, 0.09, 0.052, 0.012 * side, 0.2 * deep, 0.004, 0.02, 0.022],
  [s + 0.07, 0.112, 0.066, 0.03 * side, 0.205 * deep, 0, 0.06, 0.018],
  [0.55, 0.106, 0.058, 0.026 * side, 0.205 * deep, 0, 0.078, 0.004],
  [0.66, 0.094, 0.052, 0.021 * side, 0.205 * deep, 0, 0.08, 0],
  [0.8, 0.05, 0.036, 0.004 * side, 0.15 * deep, 0.022, 0.074, 0.002],
  [0.92, 0.013, 0.013, -0.004 * side, 0.035, 0.016, 0.03, 0.012],
  [1, 0, 0, 0, 0, 0, 0, 0],
];
const STEPS = [
  // The thrust: the longest step, the hips low behind the point.
  [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0.13, -0.03, 0.03, 0.012, 0.015, 0.025, 0, 0],
    [0.22, -0.012, 0.045, 0.016, 0.1, 0.05, 0, 0.008],
    [strikeAt(CUT.THRUST), 0.13, 0.075, 0.006, 0.27, 0.006, 0.01, 0.028],
    [strikeAt(CUT.THRUST) + 0.07, 0.155, 0.092, 0, 0.28, 0, 0.04, 0.03],
    [0.55, 0.145, 0.083, 0.003, 0.28, 0, 0.055, 0.02],
    [0.66, 0.12, 0.07, 0.006, 0.265, 0.008, 0.055, 0.008],
    [0.82, 0.05, 0.034, 0.008, 0.13, 0.035, 0.045, 0],
    [0.93, 0.012, 0.012, 0.002, 0.025, 0.012, 0.018, 0.01],
    [1, 0, 0, 0, 0, 0, 0, 0],
  ],
  across(strikeAt(CUT.LEFT), 1, 1),
  across(strikeAt(CUT.RIGHT), -1, 0.8),
  // Down from above: up on the balls of the feet with the blade, then sunk under it.
  [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0.12, -0.018, 0.012, -0.008, 0, 0.004, 0, 0.006],
    [0.24, -0.026, -0.006, -0.016, 0.03, 0.035, 0, 0.014],
    [0.33, 0.03, 0.02, -0.012, 0.13, 0.05, 0.004, 0.018],
    [strikeAt(CUT.SLASH), 0.1, 0.06, 0.002, 0.225, 0.004, 0.02, 0.026],
    [strikeAt(CUT.SLASH) + 0.06, 0.12, 0.09, 0.01, 0.23, 0, 0.055, 0.02],
    [0.56, 0.115, 0.084, 0.012, 0.23, 0, 0.078, 0.006],
    [0.67, 0.1, 0.07, 0.008, 0.225, 0, 0.082, 0],
    [0.82, 0.048, 0.036, 0, 0.13, 0.028, 0.07, 0.002],
    [0.93, 0.012, 0.012, -0.004, 0.028, 0.013, 0.026, 0.012],
    [1, 0, 0, 0, 0, 0, 0, 0],
  ],
];
/** Chained, he goes on from where he stands: the front foot comes half back, light, as the blade gathers. */
const LINKS: Record<number, Link> = {
  [CUT.LEFT]: {
    before: [0.05, 0.05, 0.002, 0.15, 0.02, 0.066, 0.002],
    at: [0.012, 0.04, -0.012, 0.07, 0.034, 0.05, 0.008],
  },
  [CUT.RIGHT]: {
    before: [0.06, 0.045, 0.026, 0.165, 0.014, 0.07, 0.002],
    at: [0.02, 0.036, 0.028, 0.085, 0.032, 0.056, 0.006],
  },
  [CUT.SLASH]: {
    before: [0.058, 0.044, -0.022, 0.15, 0.016, 0.072, 0.004],
    at: [0.012, 0.026, -0.022, 0.07, 0.03, 0.058, 0.01],
  },
};
// The specials throw him about on their own (a dash, a leap): no step in them, but the cut after one
// starts from its link.
const NONE = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0.2, 0, 0, 0, 0, 0, 0, 0],
  [0.4, 0, 0, 0, 0, 0, 0, 0],
  [0.6, 0, 0, 0, 0, 0, 0, 0],
  [1, 0, 0, 0, 0, 0, 0, 0],
];
const TRACKS = tracks([...STEPS, NONE, NONE, NONE, NONE], LINKS);
const NOW: number[] = [];

/** How much of the trunk's twist the pelvis turns with over the planted feet. */
const HIPS = 0.22;
/** How far it dips to a side and tips forward, radians a metre of the hips' way. */
const [DIP, TIP] = [2.4, 0.9];
/** How far out the knee of a foot that steps goes, a share of the step. */
const KNEES = 0.4;

/**
 * `pose` (its rot its own) with the legs of cut `cut` at `p` of its swing, the share `w` of them; the
 * feet where `stood` (solved) has them but for the steps, whatever the body turns by over them.
 * `tw`: the trunk's twist at the hips, radians.
 */
export const stepping = (
  pose: Pose,
  stood: ReturnType<typeof solve>,
  yaw: number,
  cut: number,
  p: number,
  w: number,
  tw: number,
  f?: Flow,
): Pose => {
  const k = along(TRACKS[cut], clamp(p), NOW, f);
  return footwork(pose, stood, yaw, k, w, tw, 1 + 0.16 * vary(f, 7));
};

/** `pose` with the share `w` of a row `k` of STEPS (its share left out), `own` times its way ahead: a cut's, or the held guard's (ward/). */
export const footwork = (
  pose: Pose,
  stood: ReturnType<typeof solve>,
  yaw: number,
  k: number[],
  w: number,
  tw: number,
  own = 1,
): Pose => {
  const [sn, cs] = [Math.sin(yaw), Math.cos(yaw)];
  const q = { ...pose };
  // The hips' own way is told in the body's space: to his right, up, behind him.
  q.hips = [q.hips[0] + w * k[2], q.hips[1] - w * k[1], q.hips[2] - w * k[0] * own];
  // It dips on the side the weight leaves, and tips into the step.
  const dip = mul(axis([0, 0, 1], -DIP * w * k[2]), axis([1, 0, 0], -TIP * w * k[0]));
  q.rot[J.PELVIS] = mul(mul(axis([0, 1, 0], w * HIPS * tw), dip), q.rot[J.PELVIS]);
  const s = solve(q);
  for (const [j, i] of [
    [J.THIGH_R, 3],
    [J.THIGH_L, 5],
  ]) {
    const ahead = w * k[i] * own;
    const to = add(stood.pos[j + 2], [-sn * ahead, w * Math.max(k[i + 1], 0), -cs * ahead]);
    // The knee over its own toes, as it was.
    const toe = turn(stood.rot[j + 2], [0, 0, -1]);
    const was = stood.pos[j + 1].map((v, n) => v - (stood.pos[j][n] + stood.pos[j + 2][n]) / 2);
    // (and out a little as it bends, clear of the other)
    const out = (j == J.THIGH_R ? KNEES : -KNEES) * ahead;
    const pole = toe.map((v, n) => 0.12 * v + was[n] + out * [cs, 0, -sn][n]) as Vec3;
    reach(q, s, j, to, pole);
    const shin = solve(q).rot[j + 1];
    // The foot as it lay, its heel up a little as it leaves the floor.
    const up = Math.min(w * Math.max(k[i + 1], 0) * 7, 0.35);
    q.rot[j + 2] = mul(inv(shin), mul(stood.rot[j + 2], axis([1, 0, 0], -up)));
    q.rot[j + 3] = mul(q.rot[j + 3], axis([1, 0, 0], 0.7 * up));
  }
  return q;
};
