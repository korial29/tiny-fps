// The numbers of the wall of eggs as it is drawn (docs/CAVES.md "The wall of eggs"; the user, 2026-12-29). No word nor mark
// tells him to destroy it: it beats, brighter than anything in the nest, and answers his first shot. Where each stands and
// what it takes is shared/caves/wall.ts. Metres and seconds, linear RGB.
import type { Vec3 } from '../../mesh';

/** The heartbeat: two strokes a period, never dark between, `rest` what is left then. */
export const BEAT = { period: 1.5, rest: 0.42, second: 0.32 } as const;
/** What shows through an egg's skin at rest and at the top of the beat, and as it is struck. */
export const GLEAM: { readonly [K in 'low' | 'high' | 'struck']: Vec3 } = {
  low: [0.5, 0.12, 0.02],
  high: [2.4, 1.15, 0.2],
  struck: [2.6, 2.3, 0.9],
};
/** How long a blow shows, how much the egg swells with it and how far it is thrown back. */
export const FLINCH = { life: 0.3, swell: 0.09, back: 0.05, hz: 9 } as const;
/** The health lost from which each look of an egg shows: whole, split, torn. */
export const LOOKS: readonly number[] = [0, 2, 5];
/** Its seams: how many run up it, and half their width whole, split and torn, a share of its height. */
export const SEAMS = { n: 9, wide: [0.02, 0.04, 0.066] } as const;
/** The light the wall throws in the nest: where, how far, its colour with every egg up. It goes with them. */
export const LAMP = {
  at: [-14.7, 18.5, 3.8] as Vec3,
  range: 10,
  color: [2.1, 0.92, 0.22] as Vec3,
  struck: [1.5, 1.6, 0.5] as Vec3,
} as const;
/** The drops of a blow that does not break it. */
export const DROPS = 9;
/** The silk that holds each to the rock and to the next: threads an egg, half their width. */
export const SILK = { n: 7, r: 0.016, most: 2.2 } as const;
