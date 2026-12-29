// The clearing's own numbers (docs/CAVES.md, The way out; the user, 2026-12-29): the jungle over its cliffs, what
// grows at their foot, its flowers. Drawn only; metres.
import type { Vec3 } from '../../mesh';
import { SKY } from './data';

/** The way to the sky's sun, for what is painted lit (unlit layer). */
export const SUNWARD = SKY.sun;

/** A leaf's green in the sun, three trees' worth: olive, deep, yellow. */
export const CROWNS: readonly Vec3[] = [
  [0.15, 0.27, 0.06],
  [0.09, 0.23, 0.07],
  [0.24, 0.33, 0.07],
];
/** The bark of the trees and of the fallen trunks. */
export const BARK: Vec3 = [0.33, 0.22, 0.13];
/** The moss on what lies on the ground. */
export const MOSSY: Vec3 = [0.2, 0.36, 0.08];
/** The trees on the cliffs round it: how many at most, metres past the edge, height, the crown's radius; each a `least` and a spread; leaves a clump. */
export const TREES = {
  n: 44,
  off: [2, 5],
  tall: [6, 4],
  crown: [2.2, 1.4],
  up: 43.4,
  leaves: 48,
} as const;
/** The palms that lean out over it. */
export const PALMS = { n: 13, off: [0.9, 1.4], lean: 2.6, up: 43.6, r: 0.2 } as const;
/** The trees round the canyon's rim; the gorge's (gorge.data.ts) hide them from the clearing. */
export const BEHIND = { n: 5, off: [4, 4], leaves: 30 } as const;
/**
 * The forest behind them all, one lumpy sheet round the canyon, the gorge and the clearing, so that the world has no edge: its
 * oval, its foot and its top, the height of its lumps.
 */
export const FOREST = {
  at: [51, 44] as const,
  r: [73, 41] as const,
  y: [42, 53] as const,
  lump: 3.4,
  cols: 230,
  rows: 7,
};
/** At the cliffs' foot: one every `each` metres, ferns and bushes in turn. */
export const FOOT = { each: 2.4, fern: [0.65, 0.45], bush: [0.45, 0.4] } as const;
/** The flowers: how many clumps, how many in one, how wide it is; their colours. */
export const FLOWERS = {
  clumps: 46,
  each: [5, 7],
  wide: 1.5,
  hues: [
    [0.95, 0.92, 0.8],
    [0.95, 0.68, 0.1],
    [0.55, 0.28, 0.85],
    [0.9, 0.2, 0.16],
    [0.4, 0.55, 0.95],
  ] as readonly Vec3[],
} as const;
