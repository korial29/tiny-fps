// The colours of the caves by stretch, and the numbers of their flowstone (the user, 2026-12-28: shapes "that recall a
// flow", crystals of every colour in the walls that light his way; after the caves of "Revenant": one or two strong
// colours at a time, others at the next bend). Drawn only; the stone he walks into is shared/caves/flow.data.ts's.
import type { Vec3 } from '../../mesh';
import type { Hue } from '../data';

/** The two hues of each hall and way (shared/caves/map.data.ts), in the order he comes to them. */
export const STRETCH: Readonly<Record<string, readonly [Hue, Hue]>> = {
  pit: ['blue', 'ice'],
  first: ['amber', 'red'],
  chasm: ['violet', 'blue'],
  chasmUp: ['violet', 'blue'],
  round: ['green', 'teal'],
  third: ['pink', 'violet'],
  river: ['teal', 'green'],
  bedUp: ['teal', 'green'],
  // The lawn's: blue and purple, as in the reference.
  fourth: ['blue', 'violet'],
  // Under the water (dive/data.ts; the user, 2026-12-29: "with crystals, a very beautiful passage"): cyan down it, violet and
  // amber where it opens, cool again to the cavern's light.
  sump: ['teal', 'ice'],
  diveIn: ['teal', 'blue'],
  drowned: ['violet', 'amber'],
  diveOut: ['violet', 'ice'],
  well: ['ice', 'blue'],
  crystals: ['ice', 'blue'],
  fifth: ['ice', 'pink'],
  nest: ['red', 'amber'],
  sixth: ['green', 'amber'],
  shaft: ['blue', 'violet'],
  last: ['blue', 'ice'],
};

/** Niches whose light drew him off the way (the user, 2026-12-29): what is left of it within `r` metres of each place. */
export const FAINT: readonly { at: Vec3; r: number; left: number }[] = [
  // Over the river's right, up from its bed, and over its left: the way on is straight across.
  { at: [-5.4, 7, -20.8], r: 3, left: 0.3 },
  { at: [-2.3, 1.8, -19.9], r: 3, left: 0.4 },
  { at: [-27.4, 7, -16], r: 3, left: 0.45 },
  // The bay left of the pillar, on the way to the river.
  { at: [-29.4, 5, 16.3], r: 2, left: 0.3 },
];

/** Groves of big mushrooms along the lawns' edges (dress/lawn.data.ts), each at the foot of the wall by it. */
export const GROVES: readonly Vec3[] = [
  [-28, 6, -51],
  [-27, 6.5, -55],
  [-19, 7, -59],
  [-19.4, 6.75, -52.6],
  [-13, 7.25, -59],
  // On the shore of the pool, one each side.
  [-10.4, 8.75, -58.8],
  [-10.4, 8.75, -53.2],
  [-13, 34.5, 41],
  [-7.6, 35, 42.4],
  [-11.6, 35, 46.4],
];

/** Tufts along a lawn's edge: how many to a metre of its round, how high, and how near a wall they keep. */
export const EDGE = { each: 5, high: [0.16, 0.2], wall: 0.9 } as const;

/** A wall's curtains of stone: how far apart, how wide and long, metres; how many pleats a metre; how far out of the wall. */
export const CURTAIN = {
  apart: 4,
  wide: [1.6, 2.4],
  long: [1.2, 2.6],
  pleats: 4.4,
  out: 0.3,
} as const;

/** One flow in so many has a glowing pool at its foot; its radius. */
export const BASIN = { every: 4, r: [0.4, 0.35] } as const;
