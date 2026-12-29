// The grit that falls from under a xenomorph about to drop on him, in numbers (grit.ts; docs/CAVES.md "Walls and
// ceiling"). Metres and seconds.
import type { Vec3 } from '../mesh';

/** How many come loose at once as its claws bite, then a second while it gathers: stones, dust. */
export const LOOSE = { stones: [9, 44], dust: [7, 26] } as const;
/** They come in spurts: how many a second, and the share that falls between two. */
export const SPURTS = { rate: 5.3, least: 0.25 } as const;
/** Where from round the middle of its body: ahead and behind, and to its sides, where its paws hold. */
export const FROM = { long: [0.5, 1.1], side: 0.4 } as const;
/** The stones: half their size, how fast they are thrown aside, how long one falls at most, their turns a second. */
export const STONES = { r: [0.032, 0.072], aside: 0.55, lasts: 1.5, spins: 2.2 } as const;
/** The rock where it breaks, darker than its pale face: what shows in front of it. */
export const BROKEN: readonly Vec3[] = [
  [0.3, 0.25, 0.19],
  [0.62, 0.55, 0.44],
  [0.2, 0.17, 0.14],
];
/** The dust: how fast it sinks, how long it lasts, its size and what it swells by, its thickness, the smoke's grey and blue. */
export const DUST = {
  sinks: [1.3, 1.5],
  lasts: 0.85,
  r: 0.09,
  swells: 0.24,
  thick: 1.2,
  tint: [1.9, 1.5],
} as const;
/** It is gone this far under his eyes, on the floor or near it. */
export const FLOOR = 1.7;
