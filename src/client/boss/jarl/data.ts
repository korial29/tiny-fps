// The look of what flies and what marks the floor in the Jarl's fight (docs/JARL.md; the user,
// 2026-12-25), after the Dictator's storm (../storm/data.ts), in the Krigare's dried blood and
// embers. Drawn only: the radii, the reaches and the times are the rules' (shared/boss/jarl/data.ts).
// Metres, seconds, linear RGB, over 1 to glow. All of it is opaque: on pale sand the dark reads
// first, so that each shape has a dark foot under its light.

/** Segments round a mark, and round the axe's shade. */
export const SIDES = 24;
export const SHADE_SIDES = 14;

/**
 * Where he lands: a dark disc of LEAP_R with a rim `rim` wide, a second one growing in it to the
 * rim as his time runs out, `edge` of it brighter at its front; `lift` over the sand, `step` between layers.
 */
export const MARK = {
  rim: 0.16,
  edge: 0.2,
  lift: 0.05,
  step: 0.012,
  base: [0.085, 0.012, 0.01],
  fill: [0.5, 0.025, 0.015],
  front: [1.5, 0.3, 0.05],
  ring: [1.25, 0.12, 0.04],
  /** Its last seconds, over which the fill turns to `hot`. */
  last: 0.2,
  hot: [2.6, 1.1, 0.3],
  /** The longest it waits, full, for the feet drawn a little behind the snapshots to touch the sand. */
  waits: 0.25,
} as const;

/**
 * The fangs standing on the rim, as the storm's tongues, for who sees the disc from its edge:
 * how many, their height as told and as he lands, their half width at the foot, how far they lean
 * in, by how much; past `from` metres they grow with the distance, up to `far` times.
 */
export const FANGS = {
  n: 11,
  h: [0.18, 0.85],
  w: 0.1,
  lean: 0.28,
  from: 9,
  far: 2,
  foot: [0.16, 0.012, 0.01],
  tip: [1.7, 0.42, 0.08],
} as const;

/** The shock he lands with: just past his mark, short (../storm/wave.ts). */
export const LANDING = {
  ...{ out: 0.22, life: 0.38, band: 0.7, crest: 0.4, lift: 0.07 },
  tail: [0.3, 0.1, 0.04],
  front: [0.9, 0.22, 0.06],
  top: [1.5, 0.62, 0.22],
} as const;
export const LANDING_PAST = 0.7;

/** The wave of his RISE: the Dictator's (WAVE), its times and its shape, in the Krigare's colours. */
export const RISING = {
  ...{ out: 0.4, life: 0.55, band: 1.1, crest: 0.75, lift: 0.07 },
  tail: [0.14, 0.012, 0.01],
  front: [1.4, 0.22, 0.05],
  top: [2.6, 1.1, 0.3],
} as const;

/** The howl: rings low on the sand out to its reach, `gap` seconds apart, thin, no light in them but at the crest. */
export const HOWLING = {
  ...{ out: 0.34, life: 0.5, band: 0.32, crest: 0.22, lift: 0.07 },
  tail: [0.16, 0.02, 0.05],
  front: [0.55, 0.05, 0.13],
  top: [1.2, 0.3, 0.35],
} as const;
export const HOWLS = { n: 3, gap: 0.09 } as const;

/**
 * The sand he throws up: flat puffs of it (unlit, layer -2: lit and inked they were boulders), how many, seconds they last, their speed out and up (m/s), how
 * fast the air stops them (a second) and what they fall by, their size as they leave and at its most, from when they
 * shrink away (a share of their life), their colour, `under` of it at their foot. No smoke: its grey takes no warmth (layer -3).
 */
export const DUST = {
  n: 46,
  life: 0.95,
  out: [2.5, 7.5],
  up: [1, 4.6],
  slows: 3.4,
  fall: 3,
  size: [0.12, 0.3],
  goes: 0.35,
  rgb: [0.53, 0.42, 0.27],
  under: 0.7,
} as const;

/**
 * The throw told: dashes down his line, `dash` of each `step` metres, from `from` metres before him; they
 * run out over `runs` of the time told. `half` wide each side. Dull: the sand's own colour gone to rust.
 */
export const LANE = {
  ...{ from: 1.3, step: 1.1, dash: 0.62, half: 0.055, runs: 0.55, lift: 0.045 },
  rgb: [0.36, 0.085, 0.045],
  /** Under the axe on its way, to the end of it. */
  out: [0.24, 0.06, 0.035],
} as const;

/** Under the axe: a dark spot of THROW.r with a thin rim, so that how far it is reads on the sand. */
export const SHADE = {
  rim: 0.07,
  lift: 0.06,
  base: [0.2, 0.05, 0.035],
  ring: [0.7, 0.1, 0.04],
} as const;

/**
 * What its head leaves behind it, by the time since: `n` steps over `life` seconds, between two points of the
 * axe (its own space from its middle: up, to the edge), closing on the outer one.
 */
export const TRAIL = {
  n: 10,
  life: 0.13,
  outer: [0.52, -0.46],
  inner: [0.2, -0.08],
  /** Metres from the eye at which there is none of it, and at which it is whole. */
  near: [2, 5],
  head: [1.6, 0.16, 0.12],
  tail: [0.42, 0.02, 0.016],
} as const;

/** A cut that feeds him: `n` streaks from the wounded red's chest to his, `takes` seconds, `tail` of the way long; half width, how far they swing out. */
export const FEED = {
  ...{ n: 3, takes: 0.42, late: 0.05, tail: 0.5, steps: 10, half: 0.05, swing: 0.4, chest: 1.15 },
  /** How far from him a red may be and be the one he cut. */
  within: 4.5,
  slots: 4,
  head: [2.4, 0.12, 0.08],
  end: [0.5, 0.012, 0.012],
} as const;
