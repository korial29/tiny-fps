// How a guard carries his halberd between two blows (moment.ts).
import type { Moment } from './moment';

/** On guard: side on, the weight low between his feet, the point at a man's chest. */
export const STAND: Moment = {
  hips: [-0.02, -0.075, -0.02],
  pelvis: [24, 4, -1],
  spine: [7, 7, 1],
  chest: [8, 6, 2],
  head: [0, 5, 2],
  left: [-0.07, -0.2, 0, 34, -7],
  right: [0.05, 0.2, 0, -4, -3],
  at: [-0.02, -0.06, 0.465],
  way: [-24.6, 16],
  grip: [1.134, 0.517],
  edge: [8],
  fists: [53.7, -5.1],
};

/** On the move: the shaft across him, the blade up by his right shoulder. */
export const RUN: Moment = {
  hips: [0, 0, 0],
  pelvis: [3, 0, 0],
  spine: [5, 6, 1],
  chest: [7, 4, 1],
  head: [0, 2, 0],
  left: [0, 0, 0, 0, 0],
  right: [0, 0, 0, 0, 0],
  at: [0.167, 0.107, 0.452],
  way: [-69.1, 30.4],
  grip: [1.039, 0.628],
  edge: [-20],
  fists: [74.5, -4.8],
};
