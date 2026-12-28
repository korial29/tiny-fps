// The Krigare's ship in numbers: a longship's hull of lapped planks under a riveted iron deck, a beast's head on
// its stem, a ram under it, four hooped drums with their rotors behind a shield's boss, the fore pair in
// shoulder plates, on sledge runners. Metres; model space as in ../data.ts.
import type { Vec3 } from '../../../mesh';

/** Its hull from the stern to the stem: z, half its flat bottom, half its beam, the keel's y, the gunwale's, the deck's crown. */
export const HULL = [
  [4.6, 1.34, 1.86, 1.0, 2.35, 3.5],
  [2.6, 1.34, 2.0, 0.97, 2.25, 3.6],
  [0, 1.32, 2.05, 0.96, 2.2, 3.62],
  [-2.2, 1.1, 1.85, 1.0, 2.28, 3.5],
  [-3.8, 0.66, 1.4, 1.12, 2.5, 3.25],
  [-5, 0.24, 0.78, 1.35, 2.85, 3.2],
  [-5.9, 0.05, 0.16, 1.75, 3.3, 3.4],
] as const;
export const STEM_Z = -5.9;
/** The planks a side, their lengths, how far each laps out over the one under it. */
export const STRAKES = { n: 6, long: 2.1, lap: 0.075 } as const;
/** The iron bands round hull and deck, z; the rivets' radius. */
export const BANDS = [4.42, 2.7, 0.95, -0.85, -2.6, -4.1] as const;
export const RIVET = 0.042;

/** The stem from the keel up to the beast's neck. */
export const STEM: readonly Vec3[] = [
  [0, 1.3, -4.9],
  [0, 1.75, -5.8],
  [0, 2.6, -6.2],
  [0, 3.4, -6.12],
  [0, 3.98, -5.95],
  [0, 4.28, -6.1],
];
/** Its horn on the right, from the brow. */
export const HORN: readonly Vec3[] = [
  [0.16, 4.42, -6.14],
  [0.5, 4.62, -5.98],
  [0.86, 4.52, -5.85],
  [1, 4.22, -6.05],
  [0.92, 4.02, -6.42],
];
/** The drums: centre on the right, radius, height, the forward tilt of their shafts. */
export const DRUMS = [
  { c: [2.86, 2.62, -2.75], r: 1.24, h: 0.95 },
  { c: [3.02, 2.55, 3.55], r: 1.12, h: 0.85 },
] as const;
export const DRUM_TILT = 0.12;
/** A drum's inner radius under its outer, its staves, its blades. */
export const DRUM = { wall: 0.24, staves: 16, blades: 6 } as const;
/** The shields along the gunwale: z, their radius. */
export const SHIELDS = { z: [-0.86, 0.36, 1.58], r: 0.5 } as const;
/** The runners: x, half their width. */
export const RUNNER = { x: 1.55, w: 0.24 } as const;
