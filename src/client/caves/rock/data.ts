// The numbers of the caves' rock and water as the shader draws them (glsl.ts, water.ts), drawn only.
import type { Vec3 } from '../../mesh';

/** What a rock vertex (TEX.ROCK) carries in v where the skin has its moss (0 to 1): a piece keeps its own tint, a cushion of moss is moss whole. */
export const PIECE = -1;
export const CUSHION = -2;

/** The stream's layer (render/shader/frag.ts: under -4.5 a map's own code draws it; under -2.5 it casts no shadow). */
export const STREAM = -5;
/** The fall's mark in v on that layer: how far down it is, 0 to 1, less this. */
export const FALL = -3;

/** Metres a cell of each of the grain's octaves spans (glsl.ts), the largest first, and metres of relief each stands for. */
export const GRAIN_AT = [
  { cell: 0.085, high: 0.012 },
  { cell: 0.031, high: 0.012 },
  { cell: 0.011, high: 0.0036 },
  { cell: 0.0042, high: 0.0012 },
] as const;

/** A still pool: how far past its water's edge the stone is wet, a share of its size. */
export const POOL = { rim: 0.85, flat: 0.8 } as const;

/** The moss over the rock near a moss light: metres it reaches from its foot. */
export const MOSS = { reach: 4.2 } as const;

/** Low mist over a hall's floor: its box, the height it thins over (m) and its share a metre. */
export const MISTS: { min: Vec3; max: Vec3; high: number; thick: number }[] = [
  { min: [-17, -5, 15], max: [8.5, 1, 33], high: 4.2, thick: 0.13 },
  { min: [-17, 17, -10.5], max: [9, 19, 14.5], high: 1, thick: 0.15 },
  // The drowned chamber's water: its far side goes dark, a depth to it (2026-12-29).
  { min: [15, -5, -54.5], max: [35.5, 3, -36], high: 16, thick: 0.05 },
  // The spray at the fall's foot.
  { min: [-28.5, 0.3, -28.4], max: [-21.8, 3.6, -21.8], high: 2.8, thick: 0.6 },
];

/** A halo round a glow: metres of its radius, how far under its light its middle is, and its strength. */
export const HALO = { r: 1.7, down: 0.5, k: 0.2 } as const;

/** The stream in its bed: its level (m), the box it is looked for in, and where the fall comes out of the west wall (z, half its width, its top). */
export const RIVER = {
  level: 0.42,
  x: [-30, -4],
  z: [-41, -5],
  /** The fall's foot, x (stream.ts wallAt()). */
  foot: -26,
  fall: { z: -25.2, half: 0.85, top: 8.15 },
  /** Where it runs out, under the rock. */
  out: [-9.5, -13],
} as const;

/**
 * The cold light on a runner's outline: a black xenomorph 15 m off in a dark opening was lost against the rock without
 * the pixel mode's outline (the brief of 2026-12-28: foes stay readable). None on what the player holds: from `from` metres, whole at `full`.
 */
export const RIM = { tint: [0.2, 0.36, 0.42], from: 3, full: 8 };

/**
 * The limestone (the user, 2026-12-28: light, in place of the dark rock): its cream over the tint its vertices carry,
 * the ochre and the grey it goes to, as shares of the cream. Near neutral: the glows' colours paint it.
 */
export const LIME = {
  cream: [0.68, 0.61, 0.5],
  ochre: [0.96, 0.8, 0.6],
  grey: [0.84, 0.88, 0.94],
} as const;

/**
 * The lawns (dress/lawn.data.ts LAWNS; the user, 2026-12-28: bright green grass from wall to wall): the grass's dark
 * and light patches, and the metres over which a round ends, eaten into by the rock's noise.
 */
export const LAWN = { dark: [0.13, 0.36, 0.06], light: [0.34, 0.66, 0.13], edge: 1.6 } as const;
