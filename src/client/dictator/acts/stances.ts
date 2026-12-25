// The Dictator's stances in the air and with his blade told (acts/), beside data.ts's beaten ones:
// body.ts says what the numbers are.
import type { Body } from './body';
import { STAND } from './data';

/**
 * Hanging in the air (ACT.HOVER): upright, the chest open, looking down at them, the hands low
 * before him and open, the legs trailing behind, one more than the other, the toes let down.
 */
export const HUNG: Body = {
  ...STAND,
  hips: [0, 1.03, 0],
  pelvis: [0.12, 0.05, 0.03],
  spine: [-0.06, 0, -0.02],
  chest: [-0.1, -0.04, 0],
  neck: [0.2, 0, 0],
  head: [0.26, 0, 0.04],
  clavL: [0.02, -0.1],
  clavR: [0.06, -0.06],
  legL: [-0.12, 0.23, 0.22, -0.2, 0.6, -0.69, 0.95, 0, 0.15, 0],
  legR: [0.1, 0.36, 0.36, 0.2, 0.6, -0.7, 1.14, 0, -0.18, -0.01],
  armL: [-0.33, -0.33, -0.11, 1, -0.42, -0.47, 0.81, -0.53, -0.4, -0.73, -0.59, -0.39, 0.63],
  armR: [0.36, -0.27, -0.15, 1, 0.46, -0.56, 0.8, 0.56, -0.25, -0.84, 0.52, -0.36, 0.55],
};

/** Calling the lightning (ACT.CAST): the arms up and wide, the back arched, the head thrown back, the legs behind. */
export const CALLED: Body = {
  ...HUNG,
  hips: [0, 1.04, -0.04],
  pelvis: [-0.02, 0, 0],
  spine: [-0.16, 0, 0.02],
  chest: [-0.2, 0.04, 0],
  neck: [-0.26, 0, 0],
  head: [-0.3, 0, -0.04],
  clavL: [0.27, 0.06],
  clavR: [0.45, -0.08],
  legL: [-0.13, 0.27, 0.28, -0.22, 0.6, -0.6, 1.1, 0, 0.16, 0],
  legR: [0.12, 0.42, 0.42, 0.22, 0.6, -0.6, 1.25, 0, -0.2, 0],
  armL: [-0.33, 0.36, -0.06, 1, -1, -0.4, 0.1, -0.25, 0.9, -0.3, -0.5, 0.3, 0.8],
  armR: [0.27, 0.43, -0.1, 1, 1, -0.4, 0.1, 0.2, 0.95, -0.25, 0.5, 0.3, 0.8],
};

/** Spent, low over the floor (ACT.SINK): bowed, the head hung, the shoulders dropped, the arms and the legs hanging. */
export const SLUMPED: Body = {
  ...HUNG,
  hips: [0, 0.98, 0.1],
  pelvis: [0.36, 0.06, 0.05],
  spine: [0.38, 0, 0.05],
  chest: [0.34, 0, 0.03],
  neck: [0.34, 0, 0.05],
  head: [0.36, 0.05, 0.08],
  clavL: [-0.19, 0.3],
  clavR: [-0.12, 0.16],
  legL: [-0.11, 0.13, 0.04, -0.18, 0.6, -0.9, 0.85, 0, 0.1, 0],
  legR: [0.1, 0.2, 0.2, 0.18, 0.6, -0.9, 1.1, 0, -0.14, 0],
  armL: [-0.05, -0.52, -0.1, 1, -0.6, 0, 1, 0.08, -1, -0.2, -1, 0, -0.35],
  armR: [0.09, -0.52, -0.05, 1, 0.6, 0, 1, -0.05, -1, -0.12, 1, 0, -0.35],
};

/** Falling out of the air to his knee: folded, a foot looking for the floor, the arms left behind it. */
export const DROPPED: Body = {
  ...HUNG,
  hips: [0.01, 0.96, 0.04],
  pelvis: [0.3, 0.08, 0.05],
  spine: [0.26, 0, 0],
  chest: [0.2, -0.05, 0],
  neck: [0.12, 0, 0],
  head: [0.16, 0, 0.05],
  clavL: [0.3, -0.05],
  clavR: [0.24, 0],
  legL: [-0.2, 0.2, -0.3, -0.26, 0.7, -0.9, 0.25, 0, 0.2, 0],
  legR: [0.17, 0.36, 0.34, 0.14, 0.5, -0.7, 1.05, 0, -0.1, 0.2],
  armL: [-0.42, 0.06, -0.12, 1, -1, 0.3, 0.2, -0.8, 0.2, -0.45, -0.1, 0.9, 0.3],
  armR: [0.38, -0.1, -0.24, 1, 0.5, -0.6, 0.7, 0.7, -0.1, -0.7, 0.1, 0.9, 0.2],
};

/**
 * The heavy blow told (ACT.WINDUP): turned away over his right leg behind him, the knees bent, the
 * katana in both hands behind his right shoulder, its point high and far back, his eyes on his mark.
 */
export const WOUND: Body = {
  ...STAND,
  hips: [0.09, 0.78, 0.15],
  pelvis: [0.1, -0.42, 0],
  spine: [0, -0.24, -0.05],
  chest: [-0.06, -0.24, -0.06],
  neck: [0, 0.5, 0],
  head: [0.06, 0.55, 0],
  clavL: [0.16, 0.4],
  clavR: [0.3, -0.05],
  legL: [-0.2, 0.07, -0.33, -0.25, 0.6, -0.91, 0.02, 0, 0.09, 0],
  legR: [0.25, 0.06, 0.41, 0.49, 0.6, -0.31, 0.12, 0, -0.68, 0],
  armL: [0.52, 0.09, -0.07, 1, -0.67, -0.93, -0.05, 0.96, 0.04, -0.26, -0.24, 0.59, -0.77],
  armR: [0.42, 0.12, -0.32, 1, 0.43, -0.05, -0.5, 0.91, 0.15, -0.39, 0.39, -0.66, 0.64],
  blade: [1, 0.62, 0.72, 0.36, 1, 0.3],
};

/** The blade over him on its way down. */
export const OVERHEAD: Body = {
  ...WOUND,
  hips: [0.03, 0.82, 0],
  pelvis: [0.14, -0.15, 0],
  spine: [0.06, -0.08, 0],
  chest: [0.06, -0.08, 0],
  neck: [0.02, 0.15, 0],
  head: [0.04, 0.16, 0],
  clavL: [0.3, 0.3],
  clavR: [0.35, 0.2],
  armR: [0.01, 0.31, -0.42, 1, 0.74, -0.7, -0.16, -0.19, 0.42, -0.89, 0.95, -0.16, -0.27],
  blade: [1, 0.12, 0.95, -0.15, 1, 0.3],
  armL: [0.23, 0.25, -0.33, 1, -0.43, -0.59, -0.84, 0.77, 0.35, -0.53, -0.54, -0.06, -0.84],
};

/** The blow as it meets (HEAVY_AT): the arms out ahead, the blade level at a man's chest. */
export const STRUCK: Body = {
  ...WOUND,
  hips: [0, 0.8, -0.14],
  pelvis: [0.3, 0.12, 0],
  spine: [0.2, 0.08, 0],
  chest: [0.16, 0.08, 0],
  neck: [-0.16, -0.1, 0],
  head: [-0.16, -0.1, 0],
  clavL: [0, 0.35],
  clavR: [0.05, 0.4],
  legR: [0.2, 0.16, 0.21, 0.25, 0.6, -0.9, 0.52, 0, -0.31, 0.01],
  armR: [-0.16, -0.23, -0.47, 1, 0.57, -0.81, 0.33, -0.67, -0.53, -0.52, 0.61, -0.79, 0.01],
  blade: [1, -0.05, -0.08, -1, 1, 0],
  armL: [0.06, -0.24, -0.48, 1, -0.27, -0.87, -0.56, 0.53, -0.58, -0.62, -0.69, -0.72, 0.08],
  legL: [-0.2, 0.07, -0.33, -0.25, 0.6, -0.91, 0.02, 0, 0.1, 0],
};

/** Past it: the blade down across him, his weight going on over the foot thrown ahead. */
export const CARRIED: Body = {
  ...STRUCK,
  hips: [-0.04, 0.72, -0.29],
  pelvis: [0.46, 0.26, 0.04],
  spine: [0.3, 0.2, 0.04],
  chest: [0.26, 0.18, 0.04],
  neck: [-0.1, -0.2, 0],
  head: [-0.14, -0.2, 0],
  legL: [-0.2, 0.09, -0.35, -0.3, 0.6, -0.95, 0.25, 0, 0.15, 0.2],
  legR: [0.17, 0.06, -0.62, 0.25, 0.6, -1.2, 0, 0, -0.1, 0],
  armR: [-0.23, -0.46, -0.2, 1, 0.91, 0.01, -0.46, -0.25, -0.96, 0.15, 0.64, -0.28, -0.71],
  blade: [1, -0.72, -0.5, -0.5, 1, -0.2],
  armL: [0.07, -0.46, -0.28, 1, 0.18, -0.83, -0.55, 0.19, -0.86, -0.47, -0.23, -0.51, 0.83],
};

/** The end of it: bent over his front leg, the blade gone by his left side behind him. */
export const FOLLOWED: Body = {
  ...CARRIED,
  hips: [-0.05, 0.7, -0.33],
  pelvis: [0.52, 0.34, 0.08],
  spine: [0.32, 0.26, 0.05],
  chest: [0.3, 0.22, 0.05],
  neck: [-0.05, -0.2, 0],
  head: [-0.1, -0.25, 0],
  legL: [-0.17, 0.12, -0.38, -0.33, 0.55, -0.99, 0.5, 0, 0.18, 0.4],
  armR: [-0.28, -0.39, -0.19, 1, -0.2, -0.39, -0.37, -0.2, -0.98, 0, 0.11, -0.02, -0.99],
  blade: [1, -0.88, -0.36, -0.12, 1, 0.1],
  armL: [0.05, -0.42, -0.34, 1, -0.3, -0.7, 0.9, -0.16, -0.82, -0.55, 0.12, -0.57, 0.81],
  legR: [0.17, 0.06, -0.62, 0.23, 0.6, -1.2, -0.01, 0, -0.1, 0],
};

/** Out of breath on his feet (ACT.REST): bowed, the arms hanging, the katana's point on the floor. */
export const WINDED: Body = {
  ...STAND,
  hips: [0.01, 0.84, 0.05],
  pelvis: [0.32, 0.05, 0.03],
  spine: [0.28, 0, 0.03],
  chest: [0.22, -0.04, 0],
  neck: [-0.04, 0, 0],
  head: [-0.06, 0, 0.04],
  clavL: [-0.04, 0.2],
  clavR: [-0.1, 0.18],
  armL: [-0.1, -0.5, -0.1, 1, -0.7, 0.02, 1.01, 0.12, -0.99, -0.31, -1.02, 0, -0.31],
  armR: [0.12, -0.5, -0.02, 1, 0.67, 0, 1, 0.01, -1, -0.2, 0.99, 0, -0.4],
  drag: [1, 0.5],
  blade: [0, 0.3, -0.6, -0.7, 0, 0.3],
};

/**
 * The charge told (ACT.AIM): low over wide legs, the katana drawn back at his right shoulder, its
 * point level at the mark, the left hand held out along it.
 */
export const LEVELLED: Body = {
  ...STAND,
  hips: [0.06, 0.64, 0.12],
  pelvis: [0.4, -0.3, 0],
  spine: [0.24, -0.22, 0],
  chest: [0.12, -0.22, 0],
  neck: [-0.24, 0.32, 0],
  head: [-0.26, 0.38, 0],
  clavL: [0.05, 0.4],
  clavR: [0.1, -0.2],
  legL: [-0.25, 0.06, -0.45, -0.33, 0.6, -0.92, -0.01, 0, 0.15, 0.01],
  legR: [0.26, 0.09, 0.49, 0.5, 0.4, -0.4, 0.62, 0, -0.65, 0.29],
  armL: [0.05, -0.02, -0.5, 1, -0.73, -0.71, 0.19, 0.15, 0.14, -1.02, -0.5, 0.82, 0.19],
  armR: [0.19, 0, -0.01, 1, 0.96, 0.37, 0.53, 0.38, -0.76, -0.53, 0.86, 0.5, -0.08],
  blade: [1, -0.08, -0.03, -1, 0, 0.12],
};

/** The charge (ACT.CHARGE): bent into the run, the blade thrust out ahead; the feet are the gait's own. */
export const SPEARED: Body = {
  ...STAND,
  hips: [0, 0.86, -0.02],
  pelvis: [0.42, 0.1, 0],
  spine: [0.3, 0.14, 0],
  chest: [0.16, 0.14, 0],
  neck: [-0.32, -0.18, 0],
  head: [-0.34, -0.18, 0],
  clavL: [0.04, -0.2],
  clavR: [0.06, 0.4],
  armL: [-0.2, -0.32, 0.24, 1, -0.51, 0.19, 1.03, -0.11, -0.73, -0.18, -1.03, 0.09, 0.07],
  armR: [0.07, -0.33, -0.4, 1, 0.79, 0.01, 0.66, -0.25, -0.81, -0.53, 0.96, -0.27, -0.03],
  blade: [1, -0.03, 0.02, -1, 0, 0],
};
