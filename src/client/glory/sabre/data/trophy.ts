// The trophy with the marine's sabre (trophy/data/beats.ts has the beats; the hand on the skull, the foe, the view and the sounds are
// the katana's): the blade is shorter, so the fist comes close to his throat with it and draws it through to the guard's end.
import { COMES, DRAW, DROP, LAID, LOWER, THROUGH } from '../../trophy/data/beats';
import { SWORD } from '../../trophy/data/steel';
import type { Move, Track } from '../../types';

export const STEEL: Move['steel'] = {
  ...SWORD!,
  drag: [
    [COMES, [-0.139, -0.012, -0.047, 52.4, 29.7]],
    [60, [-0.16, 0.022, 0.049, 65.8, -2.0]],
    [LAID, [-0.169, -0.007, -0.003, 71.1, -12.3]],
    [71, [-0.039, -0.023, 0.065, 72.7, -0.9]],
    [77, [-0.084, -0.02, 0.039, 66.9, -9.9]],
    [DRAW, [-0.177, 0.003, -0.034, 74.6, -0.8]],
    [THROUGH, [-0.166, 0.22, 0.04, 63.3, -13.0], true],
    [THROUGH + 6, [0.326, 0.311, -0.14, 42.1, 15.7]],
  ],
  tip: [
    [COMES, [0.05]],
    [59, [0.122]],
    [LAID + 1, [0.344]],
    [73, [0.419]],
    [DRAW, [0.282]],
    [THROUGH, [-0.011], true],
    [THROUGH + 6, [-0.05]],
  ],
};

export const ELBOW_R: Track = [
  [0, [0.6, -0.3, -1]],
  [13, [0.02, -1.38, 0.44]],
  [26, [1.53, -2.62, -0.69]],
  [39, [0.8, -1.18, -0.28]],
  [48, [0.28, -2.27, -0.17]],
  [COMES, [1.25, -1.43, 0.92]],
  [LAID, [2.03, -1.35, -0.99]],
  [DRAW, [1.41, 1.89, -0.69]],
  [THROUGH + 3, [1.67, -1.11, -0.11]],
  [103, [-0.06, -2.85, -0.64]],
  [DROP + 3, [0.48, -1.56, -1.59]],
];

export const HILT: Move['hilt'] = {
  at: [
    [0, [0.2, -1.42, 1.12]],
    [7, [0.28, -1.2, 1.02]],
    [15, [0.33, -0.7, 0.92]],
    [26, [0.45, -0.17, 0.88]],
    [36, [0.48, -0.39, 0.96]],
    [46, [0.44, -0.62, 1.25]],
    [COMES, [0.39, -0.39, 1.37]],
    [LAID, [0.47, -0.28, 1.45]],
    [THROUGH, [0.64, -0.59, 1.41], true],
    [THROUGH + 5, [0.48, -0.46, 1.23], true],
    [100, [0.65, -0.34, 1.05]],
    [LOWER, [0.55, -0.52, 0.9]],
    [DROP - 3, [0.24, -0.61, 0.87]],
    [DROP + 9, [0.23, -0.87, 0.99]],
  ],
  aim: [
    [0, [6, 52]],
    [7, [-32, 34]],
    [15, [-36, 34]],
    [26, [-18, 32]],
    [36, [-26, 22]],
    [46, [-1, 29]],
    [COMES, [40, 53]],
    [LAID, [33, -8]],
    [THROUGH, [40, 39], true],
    [THROUGH + 5, [6, 34], true],
    [100, [-27, 40]],
    [LOWER, [-22, 15]],
    [DROP - 3, [-35, 22]],
    [DROP + 9, [-13, 55]],
  ],
  left: [[0, [0]]],
  lean: [
    [6, [0]],
    [26, [0.26]],
    [LAID, [0.98]],
    [100, [0.43]],
    [DROP + 6, [0.43]],
  ],
};

/** The left open to take him, shut on his skull, open to let it fall, as with any blade; the right round the grip. */
export const CURLS: Move['curls'] = [
  [0, [0.7, 0.72]],
  [11, [0.15, 0.73]],
  [21, [0.02, 0.72]],
  [26, [0.07, 0.74], true],
  [40, [0.08, 0.72]],
  [LAID, [0.065, 0.75]],
  [92, [0.08, 0.76]],
  [LOWER, [0.07, 0.73]],
  [DROP - 1, [0.07, 0.72]],
  [DROP + 4, [0, 0.73]],
  [136, [0.6, 0.72]],
];
