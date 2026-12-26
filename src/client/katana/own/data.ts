// The four plain cuts in his own eyes (the user, 2026-12-26: "in first person the movements are too
// fast and short", "above all the slashing cut; fluid, ample, realistic movements"). The others see
// keys.ts and trunk.ts, which stay as they were.
//
// Each cut is one continuous motion, a loop out of the guard and back to it: the hands gather by the
// shoulder, the hips and the trunk lead, the arms extend through the target, the blade runs on past
// it, slows down and comes round to the guard. Its parts have keys at times of their own, so that no
// two of them turn at once: the trunk ahead, the hands, the blade last. A curve with no corner in its
// speed (spline.ts) goes through them: few keys, far apart, and none that stand still.
import { CUT } from '../../../shared/types';

/** A cut's keys, by its ticks: the grip [t, right, up, ahead of the eye] in metres, the way of the blade [t, x, y, z], the trunk [t, twist left, bend forward, lean left] and the view's roll [t, to the left] in radians. The guard, 0, is at both ends. */
export interface Keys {
  hands: number[][];
  blade: number[][];
  trunk: number[][];
  roll: number[][];
}

export const OWN: Keys[] = [
  // The thrust: drawn back to the right hip, the point dropping onto the line, then the whole body
  // behind it, long out, and back round under.
  {
    hands: [
      [4.1, 0.132, -0.21, 0.295],
      [8.7, 0.053, -0.166, 0.488],
      [11.9, 0.009, -0.146, 0.528],
      [17.9, 0.048, -0.237, 0.414],
    ],
    blade: [
      [4.9, 0.217, 0.392, 0.891],
      [8.1, 0.03, 0.151, 1.017],
      [12.5, -0.056, 0.132, 0.969],
      [18.5, 0.02, 0.488, 0.852],
    ],
    trunk: [
      [3.5, -0.3, -0.05, -0.02],
      [9.5, 0.34, 0.2, 0.05],
      [14, 0.27, 0.16, 0.04],
    ],
    roll: [
      [4, 0.012],
      [10, -0.016],
    ],
  },
  // The cut from the left: up by the left shoulder, across and down, to low on the right.
  {
    hands: [
      [5.6, -0.358, -0.119, 0.502],
      [10.7, 0.062, -0.268, 0.514],
      [15.9, 0.317, -0.407, 0.318],
      [22.9, 0.186, -0.294, 0.355],
    ],
    blade: [
      [6.5, -0.564, 0.806, 0.159],
      [11.3, -0.137, 0.337, 1.082],
      [17.2, 0.468, 0.001, 0.873],
      [23.2, 0.292, 0.492, 0.818],
    ],
    trunk: [
      [4.6, 0.26, -0.04, 0.05],
      [10, -0.06, 0.05, -0.02],
      [16, -0.36, 0.13, -0.08],
      [22, -0.24, 0.09, -0.05],
    ],
    roll: [
      [5.5, 0.02],
      [14, -0.035],
      [21, -0.018],
    ],
  },
  // The cut from the right: the same turned round, shorter on the far side, where the right arm
  // reaches across the body.
  {
    hands: [
      [5.2, 0.288, -0.095, 0.418],
      [11.3, 0.073, -0.306, 0.554],
      [16.3, -0.163, -0.414, 0.416],
      [22.4, -0.007, -0.284, 0.452],
    ],
    blade: [
      [5.9, 0.637, 0.825, 0.234],
      [11.2, 0.035, 0.205, 0.993],
      [17.1, -0.78, 0, 0.869],
      [22.2, -0.208, 0.431, 0.763],
    ],
    trunk: [
      [4.4, -0.2, -0.04, -0.05],
      [10, 0.08, 0.05, 0.02],
      [16, 0.32, 0.13, 0.08],
      [22, 0.2, 0.09, 0.05],
    ],
    roll: [
      [5.5, -0.02],
      [14, 0.035],
      [21, 0.018],
    ],
  },
  // The cut down, a kesa-giri: up by the right shoulder, down the line of a monk's sash, from high on
  // the right through the middle to low on the left, where the blade runs out.
  {
    hands: [
      [5.9, 0.18, -0.224, 0.563],
      [14.4, 0.038, -0.209, 0.572],
      [18.3, -0.193, -0.366, 0.338],
      [25.6, -0.062, -0.265, 0.395],
    ],
    blade: [
      [8.5, 0.484, 1.02, -0.011],
      [13.9, 0.039, 0.167, 0.965],
      [18.9, -0.397, -0.136, 0.884],
      [26.1, -0.094, 0.262, 1.123],
    ],
    trunk: [
      [5, -0.2, -0.12, -0.05],
      [12.5, 0.06, 0.05, 0.01],
      [19.5, 0.3, 0.28, 0.08],
      [26, 0.18, 0.17, 0.05],
    ],
    roll: [
      [7, -0.022],
      [17, 0.032],
      [25, 0.015],
    ],
  },
];

/**
 * The way from a cut into the one chained on it, by the cut left (shared/blade.ts chained()): keys as
 * above between the two, in ticks from the hand-over (before it below 0), off the one's last keys at
 * its share FROM and onto the other's at its tick `to`, each at the speed it has there.
 */
export const LINKS: (Keys & { to: number })[] = [
  // Out of the thrust, back round to the left shoulder.
  {
    to: 7,
    hands: [[-0.7, -0.002, -0.431, 0.402]],
    blade: [[-1.1, -0.179, 0.543, 0.813]],
    trunk: [[-2, 0.2, 0.04, 0.03]],
    roll: [],
  },
  // From low on the right up to the right shoulder.
  {
    to: 7,
    hands: [[-0.7, 0.205, -0.378, 0.471]],
    blade: [[-1.5, 0.73, 0.426, 0.66]],
    trunk: [[-2, -0.27, 0.05, -0.06]],
    roll: [],
  },
  // From low on the left up the middle and over to the right shoulder.
  {
    to: 9,
    hands: [[-0.1, -0.033, -0.238, 0.754]],
    blade: [[-1, -0.293, 1.088, 0.693]],
    trunk: [[-1, 0.1, 0, 0.01]],
    roll: [],
  },
  // From low on the left up to the left shoulder.
  {
    to: 7,
    hands: [[-0.8, -0.198, -0.258, 0.502]],
    blade: [[-2.1, -0.775, 0.575, 0.727]],
    trunk: [[-2, 0.27, 0.08, 0.06]],
    roll: [],
  },
];
/** The share of a cut from which its way into the next one parts from its own way home. */
export const FROM = 0.55;

/** The part of each cut that leaves a ribbon of light, shares of the swing off its strike: from the top of the wind-up to where the blade has slowed down. */
export const RIBBON = [
  [-0.05, 0.08],
  [-0.12, 0.17],
  [-0.12, 0.17],
  [-0.12, 0.17],
];
/** How far the hands of one cut stray from another's, metres, and the way of its blade: in the wind-up and past the strike, never on it. */
export const STRAY = [0.009, 0.045];
/** How much further from the guard a heavy release goes, from its strike on: his arms are near their reach already. */
export const HEAVIER = 1.12;
/** The cuts these are for. */
export const isOwn = (cut: number) => cut <= CUT.SLASH;
