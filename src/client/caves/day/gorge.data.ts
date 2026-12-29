// The gorge's own look (docs/CAVES.md, The way out; the user, 2026-12-29: "an outdoor passage before arriving in the clearing"):
// what grows down its cliffs, at their foot and over them. Drawn only; metres. Its shape is shared/caves/outside.data.ts's.

/** Along each cliff, one every `each` metres: over its edge rocks, trees and palms, how far back; a `least` and a spread. The trees' crowns have half the clearing's `leaves`, larger: they are seen from 8 m under them, never nearer. */
export const TOPS = {
  rock: { each: 3, size: [1.3, 1.6], tall: 1 },
  tree: { each: 6.8, off: [1.8, 4], tall: [6, 4], crown: [2.3, 1.3], leaves: 30 },
  palm: { each: 16, off: [0.9, 1.3] },
} as const;
/** Down it: creepers from its edge, roots, and a fern or a bush out of a crack, `from` over the floor to `to`. */
export const SIDES = {
  creeper: { each: 1.9, long: [2, 5] },
  root: { each: 5.5, long: [4, 3.5] },
  sill: { each: 3, from: 2.4, to: 6.8, fern: [0.45, 0.4], bush: [0.3, 0.3] },
} as const;
/** At its foot: ferns, a bush in three, broad leaves in the shade; and roots that come out of it over the ground. */
export const FEET = {
  each: 1.15,
  fern: [0.6, 0.55],
  bush: [0.4, 0.4],
  root: { each: 6.5, long: [2, 1.8], r: 0.06 },
} as const;
/** Clumps of flowers along it, one every so many metres, how many in one and how wide. */
export const BLOOMS = { each: 3.2, n: [4, 6], wide: 0.9 } as const;
/** Lianas hung from one cliff to the other: a share of the gorge's points along its chain, their height over the floor, how far they sag. */
export const LIANAS: readonly (readonly [leg: number, t: number, high: number, sag: number])[] = [
  [1, 0.55, 7.2, 1.4],
  [2, 0.5, 7, 1.7],
  [2, 0.62, 7.6, 0.9],
  [4, 0.35, 8.4, 2],
  [6, 0.5, 8.6, 1.8],
  [6, 0.7, 8, 1.1],
  [8, 0.55, 7.8, 1.5],
];
/** Stones in the water and at its edge: how many a pool, their size. */
export const WET = { n: 5, size: [0.09, 0.2] } as const;
/** What hangs from the bridge of rock: creepers along each of its two edges, how long. */
export const BRIDGE = { n: 9, long: [0.7, 1.7] } as const;
