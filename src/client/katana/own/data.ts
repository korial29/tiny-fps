// The four plain cuts in his own eyes (the user, 2026-12-26: "in first person the movements are too
// fast and short", "above all the slashing cut; fluid, ample, realistic movements"). The others see
// keys.ts and trunk.ts, which stay as they were. Then, the same day: "ampler movements that go
// further, even if the blade leaves the screen, that's fine": the ends of the arcs are out of the view.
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
  /** How far the trunk goes forward under the eye, metres: with the wrists straight on the grip the arms alone are at their reach. */
  lunge?: number[][];
}

export const OWN: Keys[] = [
  // The thrust: drawn back to the right hip, the point dropping onto the line, then the whole body
  // behind it, long out, and back round under.
  {
    hands: [
      [5.8, 0.129, -0.177, 0.311],
      [8.7, 0.102, -0.21, 0.453],
      [12, 0.049, -0.254, 0.493],
      [18.8, 0.028, -0.3, 0.267],
    ],
    blade: [
      [5, 0.172, 0.739, 1.173],
      [8.6, -0.006, 0.143, 0.859],
      [11.8, -0.07, 0.264, 0.796],
      [17.7, 0.061, 0.476, 0.606],
    ],
    trunk: [
      [3.5, -0.36, -0.05, -0.03],
      [9.5, 0.55, 0.4, 0.07],
      [15, 0.18, 0.12, 0.03],
    ],
    roll: [
      [4, 0.018],
      [10, -0.026],
    ],
    lunge: [
      [3.6, -0.03],
      [9.6, 0.13],
      [16, 0.03],
    ],
  },
  // The cut from the left: up by the left shoulder, across and down, to low on the right.
  {
    hands: [
      [5.6, -0.375, -0.211, 0.508],
      [10.1, 0.067, -0.33, 0.596],
      [14.7, 0.317, -0.437, 0.297],
      [22.1, 0.278, -0.295, 0.348],
    ],
    blade: [
      [6.2, -0.586, 0.883, 0.162],
      [11.9, -0.052, 0.2, 0.966],
      [16.7, 0.753, 0.085, 0.684],
      [23.8, 0.39, 0.464, 0.588],
    ],
    trunk: [
      [4.6, 0.36, -0.05, 0.07],
      [10, -0.06, 0.07, -0.02],
      [16, -0.5, 0.18, -0.11],
      [22, -0.32, 0.11, -0.07],
    ],
    roll: [
      [5.5, 0.03],
      [14, -0.05],
      [21, -0.026],
    ],
  },
  // The cut from the right: the same turned round, shorter on the far side, where the right arm
  // reaches across the body.
  {
    hands: [
      [5, 0.359, -0.209, 0.299],
      [10.7, 0.094, -0.244, 0.473],
      [18, -0.376, -0.592, 0.459],
      [21.6, -0.28, -0.236, 0.422],
    ],
    blade: [
      [6.4, 0.677, 0.636, 0.421],
      [11, 0.038, 0.22, 0.873],
      [17.2, -0.916, -0.157, 1.09],
      [22.3, -0.589, 0.568, 0.722],
    ],
    trunk: [
      [4.4, -0.32, -0.05, -0.07],
      [10, 0.08, 0.07, 0.02],
      [16, 0.48, 0.18, 0.11],
      [22, 0.3, 0.11, 0.07],
    ],
    roll: [
      [5.5, -0.03],
      [14, 0.05],
      [21, 0.026],
    ],
  },
  // The cut down, a kesa-giri: up by the right shoulder, down the line of a monk's sash, from high on
  // the right through the middle to low on the left, where the blade runs out.
  {
    hands: [
      [8.6, 0.307, -0.036, 0.328],
      [13.7, 0.021, -0.311, 0.639],
      [19.3, -0.359, -0.734, 0.329],
      [25.8, -0.134, -0.416, 0.456],
    ],
    blade: [
      [8.2, 0.4, 0.91, -0.276],
      [14.1, 0.066, 0.172, 0.972],
      [18.9, -0.719, -0.342, 0.942],
      [26.2, -0.293, 0.275, 0.822],
    ],
    trunk: [
      [5, -0.32, -0.15, -0.07],
      [12.5, 0.06, 0.07, 0.01],
      [19.5, 0.44, 0.36, 0.11],
      [26, 0.26, 0.2, 0.06],
    ],
    roll: [
      [7, -0.034],
      [17, 0.052],
      [25, 0.024],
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
    hands: [[-2, -0.312, -0.508, 0.315]],
    blade: [[-1.3, -0.432, 0.357, 0.295]],
    trunk: [[-2, 0.2, 0.04, 0.03]],
    roll: [],
  },
  // From low on the right up to the right shoulder.
  {
    to: 7,
    hands: [[0.2, 0.409, -0.299, 0.226]],
    blade: [[-2.5, 1.149, 0.129, 0.742]],
    trunk: [[-2, -0.27, 0.05, -0.06]],
    roll: [],
  },
  // From low on the left up the middle and over to the right shoulder.
  {
    to: 9,
    hands: [[1.1, 0.029, -0.277, 0.552]],
    blade: [[-1.7, -0.149, 0.541, 0.447]],
    trunk: [[-1, 0.1, 0, 0.01]],
    roll: [],
  },
  // From low on the left up to the left shoulder.
  {
    to: 7,
    hands: [[1, -0.517, -0.414, 0.594]],
    blade: [[-2.6, -1.026, 0.332, 0.515]],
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
/**
 * A plain cut chained on a special: the share of its swing over which it forgets where that one left
 * the blade, and how much further ahead the blade points meanwhile. Straight over from an arc's end to
 * the shoulder, the wrists change sides in one frame.
 */
export const EASY = { worn: 0.34, ahead: 0.4 } as const;
/** The cuts these are for. */
export const isOwn = (cut: number) => cut <= CUT.SLASH;
