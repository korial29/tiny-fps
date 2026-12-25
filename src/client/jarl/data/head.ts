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
 * What makes that face his, more savage than theirs: how much longer the crown's spikes are, from their foot's height;
 * how much wider the jaw is, at the height and over the reach given; how far the brow stands out, the same;
 * how much brighter his seeing eye burns.
 */
export const SPIKES = { from: 0.27, longer: 0.8 };
export const JAW = { at: 0.055, reach: 0.07, wide: 0.12 };
export const SCOWL = { at: 0.222, reach: 0.035, out: 0.009 };
export const GLARE = 1.7;

/** The war mask: an iron face, its brow low over the slits, its jaw bared. */
export const MASK: Flesh[] = [
  { at: [0, 0.2, -0.01], size: [0.128, 0.142, 0.178], k: 0 },
  { at: [0, 0.1, -0.085], size: [0.1, 0.125, 0.105], k: 0.05 },
  // The jaw to its point, the cheekbone, the brow, the ridge of the nose.
  { a: [0, -0.022, -0.145], b: [0.055, 0.03, -0.1], r: [0.03, 0.032], k: 0.04 },
  { a: [0.062, 0.115, -0.152], b: [0.112, 0.15, -0.03], r: [0.021, 0.024], k: 0.025 },
  { a: [0, 0.226, -0.186], b: [0.105, 0.268, -0.105], r: [0.021, 0.02], k: 0.014 },
  { a: [0, 0.235, -0.192], b: [0, 0.098, -0.196], r: [0.012, 0.019], k: 0.016 },
  // The crest, from the brow over the crown, blunt.
  { a: [0, 0.25, -0.185], b: [0, 0.36, -0.08], r: [0.013, 0.022], k: 0.02 },
  { a: [0, 0.36, -0.08], b: [0, 0.33, 0.1], r: [0.022, 0.014], k: 0.02 },
];
/** Cut out of it: the slit of the eye, the bared mouth, the cheek's two gills. */
export const MASK_HOLES: Flesh[] = [
  { a: [0.03, 0.184, -0.205], b: [0.092, 0.214, -0.155], r: [0.0115, 0.008], k: 0 },
  { a: [0, 0.052, -0.215], b: [0.056, 0.066, -0.172], r: [0.0165, 0.011], k: 0 },
  { a: [0.088, 0.09, -0.12], b: [0.102, 0.05, -0.08], r: [0.005, 0.005], k: 0 },
  { a: [0.104, 0.1, -0.085], b: [0.112, 0.06, -0.05], r: [0.005, 0.005], k: 0 },
];
/** The room for his head in it, open behind and below. */
export const MASK_ROOM: Flesh[] = [
  { at: [0, 0.18, 0.02], size: [0.108, 0.125, 0.168], k: 0 },
  { a: [0, 0.1, 0.02], b: [0, -0.15, 0.06], r: [0.085, 0.09], k: 0.03 },
  { a: [0, 0.16, 0.08], b: [0, 0.14, 0.3], r: [0.1, 0.11], k: 0.03 },
];
/** The glow behind the slit: its two ends, its thickness. */
export const GAZE: [Vec3, Vec3, number] = [[0.034, 0.185, -0.178], [0.088, 0.211, -0.145], 0.0085];
/** The iron mask's teeth of bone: across, their root and tip, how thick: four fangs, the rest pegs. */
export const MASK_TEETH: [number, number, number, number][] = [
  [0.01, 0.07, 0.042, 0.0065],
  [0.026, 0.074, 0.028, 0.0085],
  [0.042, 0.074, 0.046, 0.006],
  [0.016, 0.03, 0.058, 0.0065],
  [0.034, 0.034, 0.072, 0.0085],
];
/** The horns: three knots; the left one is broken off part of the way. */
export const HORNS: Vec3[] = [
  [0.1, 0.255, -0.05],
  [0.31, 0.26, 0.0],
  [0.265, 0.52, -0.12],
];
export const HORN = { r: 0.041, broken: 0.52 };

/** His dreadlocks: each its turn from ahead towards his right (radians), the root's height, its length. */
export const LOCKS: [number, number, number][] = [
  [1.2, 0.16, 0.5],
  [1.45, 0.2, 0.62],
  [1.7, 0.16, 0.72],
  [1.95, 0.21, 0.66],
  [2.2, 0.16, 0.8],
  [2.45, 0.22, 0.7],
  [2.7, 0.16, 0.86],
  [2.95, 0.22, 0.76],
  // A second row, from the crown.
  [1.25, 0.268, 0.5],
  [1.75, 0.285, 0.6],
  [2.25, 0.275, 0.72],
  [2.75, 0.285, 0.66],
];
/** Their thickness at root and tip, the scalp's half width and depth up to `brow`, how much higher it closes, how far they lie off him. */
export const LOCK = { r: [0.024, 0.014], round: [0.1, 0.15], brow: 0.16, top: 0.155, off: 0.045 };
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
