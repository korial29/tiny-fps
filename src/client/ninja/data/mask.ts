// The ninja's hood's tuned numbers (mask.ts builds the hood and guard from them).

/** The suit's and the hood's black, a touch of blue in it. */
export const CLOTH = [0.035, 0.036, 0.042];
/**
 * 忍, its strokes as lines in a unit square, y up: 刃 (the turn and hook, the sweep down to the
 * left, its dot), then 心 (the left dot, the hook along the bottom, the middle and the right dots).
 */
export const KANJI = [
  [0.12, 0.92, 0.84, 0.92, 0.78, 0.5, 0.68, 0.56],
  [0.52, 0.98, 0.46, 0.72, 0.14, 0.48],
  [0.26, 0.76, 0.34, 0.64],
  [0.14, 0.32, 0.08, 0.14],
  [0.3, 0.38, 0.34, 0.06, 0.82, 0.06, 0.88, 0.2],
  [0.5, 0.38, 0.56, 0.26],
  [0.8, 0.36, 0.9, 0.24],
];
