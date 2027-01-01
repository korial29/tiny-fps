// The insurgent city's wet night (docs/UPRISING.md): its asphalt, its puddles and what they show, its neon.
// Read by wet/glsl.ts, which only this map compiles. Metres, seconds.
import type { Rgb } from '../kit';

/** The asphalt: its aggregate's lumps and its blotches a metre, its cracks (cells of the plates' texture a metre, half a crack's width in a cell, the share of ground cracked), the squares cut open and filled again (their sides, the share of them). */
export const TAR = {
  grit: 62,
  lump: 17,
  cracks: { per: 1.6, wide: 0.018, share: 0.52 },
  cut: { x: 2.7, z: 4.1, share: 0.14 },
} as const;
/** Where wheels wore the lanes: metres from a road's middle, the avenue's then the south street's. */
export const TRACKS = { avenue: [0.4, 1.65], south: [0.65, 0.65], half: 0.17 } as const;
/** Tyre marks: where each starts, its way (radians from +x toward +z), its length, how it bends (metres aside a metre squared), the metres between its two wheels. */
export const SKIDS: readonly (readonly [number, number, number, number, number, number])[] = [
  [-32.6, 18.5, -1.62, 7.5, 0.02, 1.4],
  [-30.1, -7, 1.4, 6.5, -0.03, 1.45],
  [-31.9, -3.9, -1.5, 8, 0.045, 1.4],
  [-24.5, 24.2, -0.06, 6.5, 0.018, 1.4],
  [-3, 23.1, 0.05, 9, -0.012, 1.4],
  [17, 23.9, 3.2, 7, 0.02, 1.4],
];
/** Strength and exponent of the highlights on damp asphalt, damp slabs and under a film of water (render/shader/vert.ts SPEC). */
export const SHEEN = { road: [1.5, 34], walk: [0.6, 46], film: [2.2, 160] } as const;
/** How much of its colour the damp leaves the asphalt and the slabs. */
export const DAMP = { road: 0.72, walk: 0.74 } as const;

/** Water: how far a shore wanders (a share of its puddle), how wide the damp runs past it, the ripple's slope, the least it mirrors, the colour it leaves the ground under it, the share of road under thin films besides. */
export const WATER = {
  wander: 0.42,
  ripple: 0.014,
  least: 0.55,
  deep: 0.3,
  films: 0.59,
} as const;
/**
 * What a puddle mirrors, tested along the one ray of each of its pixels: the city's boxes, the largest `boxes`
 * of them, and its lights, those within `reach` of a puddle, the nearest `lights`. The cheaper setting: `boxes`
 * at 16 (the towers, without cars nor shops) and `lights` at 24.
 */
export const MIRRORED = { boxes: 48, lights: 72, reach: 34, high: 2.9, wide: 1.5 } as const;
/** A light's stretched glow in the water: its least half width and half height as slopes, its gain by kind: a lamp, a neon, a fire. */
export const STREAK = { wide: 0.012, tall: 0.12, lamp: 2.2, neon: 1.5, fire: 3 } as const;
/** A lamp's and a fire's colour in the water. */
export const LAMP_GLOW: Rgb = [1, 0.66, 0.34];
export const FIRE_GLOW: Rgb = [1, 0.36, 0.06];

/** The light a neon throws: metres it reaches, its gain on a wall and the ground, and how much of it the damp ground streaks. */
export const THROWN = { reach: 4.6, gain: 0.85, streak: 0.7 } as const;
/**
 * The neon's tempers, drawn from each sign's number, as shares: most hold steady, some dip now and then, some
 * buzz and drop out, a few hardly catch. A tube changes at most once every `slot` seconds, so it never flashes
 * more than 1 / (2 * slot) times a second; `ramp` is the share of a slot a change takes.
 */
export const TEMPER = {
  steady: 0.56,
  dips: 0.78,
  buzz: 0.93,
  slot: 0.36,
  ramp: 0.22,
  dead: 0.05,
} as const;
/** A lit tube's layer: LIGHT less a step a sign, so its pixels know whose they are; over the smoke's (-2.5). */
export const SIGN_STEP = 0.004;
export const MOST_SIGNS = 110;
