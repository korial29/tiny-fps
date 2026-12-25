// The skull of a prey as numbers (skull.ts): its right side's masses and what is cut out of them,
// a man's size, the middle of the brain at 0. Metres.
import type { Flesh } from './body';

export const SKULL: Flesh[] = [
  { at: [0, 0.01, 0.012], size: [0.07, 0.073, 0.088], k: 0 },
  // The brow, the cheekbone, the upper jaw.
  { a: [0, 0.008, -0.074], b: [0.05, 0.004, -0.056], r: [0.014, 0.014], k: 0.02 },
  { a: [0.05, -0.034, -0.052], b: [0.064, -0.022, 0.0], r: [0.012, 0.009], k: 0.015 },
  { a: [0, -0.045, -0.062], b: [0.02, -0.066, -0.052], r: [0.026, 0.022], k: 0.025 },
];
export const HOLES: Flesh[] = [
  { at: [0.03, -0.016, -0.078], size: [0.02, 0.018, 0.03], k: 0 },
  { a: [0, -0.034, -0.098], b: [0.006, -0.048, -0.094], r: [0.006, 0.0085], k: 0 },
  // The hollow of the temple, the open underside.
  { at: [0.078, -0.012, -0.036], size: [0.014, 0.02, 0.024], k: 0 },
  { at: [0, -0.08, 0.025], size: [0.045, 0.035, 0.05], k: 0 },
];
/** The teeth: how many, their arc's radius, the heights of root and tip, the arc's middle. */
export const BITE: [number, number, number, number, number] = [9, 0.032, -0.074, -0.096, -0.044];
