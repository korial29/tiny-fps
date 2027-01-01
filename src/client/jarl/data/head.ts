// The Jarl's head as numbers (head.ts): his war mask, his dreadlocks and beard, his scars. In the head's own space:
// metres from the point of the chin, y up, -z ahead, his right side's unless said.
import type { Vec3 } from '../../mesh';
import type { Flesh } from './body';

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

/**
 * The war mask (the user, 2027-01-01: metal, and "no horns on the helmet"): a skull of steel, its brow low over deep sockets, its
 * cheekbones out, its jaw bared; over the crown a keel and two plates that lie back along it, blunt.
 */
export const MASK: Flesh[] = [
  { at: [0, 0.2, -0.01], size: [0.13, 0.143, 0.18], k: 0 },
  { at: [0, 0.1, -0.085], size: [0.096, 0.125, 0.108], k: 0.045 },
  // The jaw to its point, square at the chin; the cheekbone, the brow, the bridge of the nose.
  { a: [0, -0.018, -0.15], b: [0.062, 0.034, -0.1], r: [0.032, 0.032], k: 0.03 },
  { a: [0.05, 0.118, -0.166], b: [0.118, 0.15, -0.04], r: [0.021, 0.025], k: 0.016 },
  { a: [0, 0.232, -0.19], b: [0.11, 0.268, -0.1], r: [0.024, 0.021], k: 0.01 },
  { a: [0, 0.24, -0.195], b: [0, 0.15, -0.2], r: [0.016, 0.01], k: 0.012 },
  // The keel from the brow over the crown to the nape, and a plate each side of it.
  { a: [0, 0.262, -0.19], b: [0, 0.324, -0.08], r: [0.017, 0.024], k: 0.03 },
  { a: [0, 0.324, -0.08], b: [0, 0.324, 0.1], r: [0.024, 0.018], k: 0.03 },
  { a: [0.052, 0.284, -0.135], b: [0.06, 0.308, -0.03], r: [0.018, 0.022], k: 0.03 },
  { a: [0.06, 0.308, -0.03], b: [0.056, 0.286, 0.11], r: [0.022, 0.015], k: 0.03 },
];
/** Cut out of it: the eye's socket, the nose's, the bared mouth, the cheek's two gills, the temple's seam. */
export const MASK_HOLES: Flesh[] = [
  { a: [0.036, 0.186, -0.2], b: [0.082, 0.2, -0.17], r: [0.022, 0.0185], k: 0 },
  { a: [0.011, 0.118, -0.215], b: [0.004, 0.15, -0.215], r: [0.014, 0.006], k: 0 },
  { a: [0, 0.052, -0.215], b: [0.06, 0.07, -0.17], r: [0.021, 0.014], k: 0 },
  { a: [0.088, 0.09, -0.12], b: [0.102, 0.05, -0.08], r: [0.005, 0.005], k: 0 },
  { a: [0.104, 0.1, -0.085], b: [0.112, 0.06, -0.05], r: [0.005, 0.005], k: 0 },
  { a: [0.126, 0.215, -0.07], b: [0.136, 0.225, 0.05], r: [0.007, 0.007], k: 0 },
];
/** The room for his head in it, open behind and below. */
export const MASK_ROOM: Flesh[] = [
  { at: [0, 0.18, 0.02], size: [0.108, 0.125, 0.168], k: 0 },
  { a: [0, 0.1, 0.02], b: [0, -0.15, 0.06], r: [0.085, 0.09], k: 0.03 },
  { a: [0, 0.16, 0.08], b: [0, 0.14, 0.3], r: [0.1, 0.11], k: 0.03 },
];
/** The eye burning in the socket: its two ends, its thickness. */
export const GAZE: [Vec3, Vec3, number] = [[0.04, 0.184, -0.176], [0.08, 0.199, -0.152], 0.0085];
/** The temple's lit seam, the same. */
export const SEAM: [Vec3, Vec3, number] = [[0.1245, 0.215, -0.068], [0.131, 0.225, 0.048], 0.0045];
/** The mask's teeth of steel: across, their root and tip, how thick: pegs, four of them longer. */
export const MASK_TEETH: [number, number, number, number][] = [
  [0.01, 0.073, 0.05, 0.0085],
  [0.029, 0.077, 0.036, 0.0095],
  [0.047, 0.078, 0.054, 0.0075],
  [0.011, 0.028, 0.046, 0.0085],
  [0.03, 0.032, 0.058, 0.0085],
  [0.047, 0.042, 0.056, 0.007],
];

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
