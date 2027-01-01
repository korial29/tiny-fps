// The Jarl's head as numbers (head.ts): his dreadlocks and beard, his scars; his war mask: data/mask.ts. In the head's own space:
// metres from the point of the chin, y up, -z ahead, his right side's unless said.
import type { Vec3 } from '../../mesh';

/** Where his chin is on him as he is sculpted. */
export const HEAD_AT: Vec3 = [0, 2.232, -0.145];
/**
 * The Krigare's sculpted head (hunter/model/bare.ts) on him: its size against theirs, its chin's height there:
 * as high and as wide on him as before theirs grew (1.12 and 1.874 until 2026-12-25), so that his mask, his neck
 * and his dreadlocks fit it still. */
export const HEAD_K = 1.05;
export const HEAD_CHIN = 1.835;
/**
 * What makes that face his, more savage than theirs: how much wider the jaw is, at the height and over the reach given; how far the brow stands out, the same;
 * how much brighter his seeing eye burns.
 */
export const JAW = { at: 0.055, reach: 0.07, wide: 0.12 };
export const SCOWL = { at: 0.222, reach: 0.035, out: 0.009 };
export const GLARE = 1.7;

/** His dreadlocks: each its turn from ahead towards his right (radians), the root's height, its length. */
export const LOCKS: [number, number, number][] = [
  [1.2, 0.16, 0.5],
  [1.45, 0.2, 0.62],
  [1.7, 0.16, 0.72],
  [1.95, 0.21, 0.5],
  [2.2, 0.16, 0.46],
  [2.45, 0.22, 0.5],
  [2.7, 0.16, 0.44],
  [2.95, 0.22, 0.48],
  // A second row, from the crown.
  [1.25, 0.268, 0.5],
  [1.75, 0.285, 0.6],
  [2.25, 0.275, 0.56],
  [2.75, 0.285, 0.52],
];
/** How far those on his left are swept behind his shoulder, off his axe's head, which he carries there. */
export const SWEPT = 0.9;
/** Their thickness at root and tip, the scalp's half width and depth up to `brow`, how much higher it closes, how far they lie off him. */
export const LOCK = { r: [0.024, 0.014], round: [0.1, 0.15], brow: 0.16, top: 0.155, off: 0.078 };
/** The beard's: across, ahead, its length. */
export const BEARD: [number, number, number][] = [
  [0, -0.128, 0.3],
  [0.034, -0.118, 0.24],
  [0.062, -0.096, 0.17],
];

/** The scars of his face (his left is -x), each its points (x, y) and its width. */
export const FACE_CUTS: [number[][], number][] = [
  [
    [
      [-0.02, 0.265],
      [-0.045, 0.215],
      [-0.06, 0.16],
      [-0.066, 0.1],
      [-0.06, 0.055],
    ],
    0.014,
  ],
  [
    [
      [-0.052, 0.27],
      [-0.074, 0.22],
      [-0.085, 0.165],
      [-0.088, 0.115],
    ],
    0.011,
  ],
  [
    [
      [0.05, 0.14],
      [0.03, 0.105],
      [0.022, 0.07],
      [0.028, 0.03],
    ],
    0.009,
  ],
];
/** The blind eye, and the red paint under and round the eyes: its band's heights. */
export const BLIND: Vec3 = [0.62, 0.66, 0.6];
export const PAINT = [0.13, 0.225];
