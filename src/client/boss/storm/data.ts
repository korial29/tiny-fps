// The look of the Dictator's lightning (docs/BOSS.md "STORM"; the user, 2026-12-24: he levitates and
// sends intermittent lightning) and of the shock wave of his RISE. Drawn only: the rules' numbers
// (the radius, the warning's time, the shock's reach) are read from shared/boss/acts.ts. Metres,
// seconds, linear RGB, over 1 to glow. Nothing blinks: each volley lights the floor once.

/** Segments round a mark, a flash and the shock wave: a flat 24-gon's sides are 3 cm in at BOLT_R. */
export const SIDES = 24;

/**
 * The warning (mark.ts): a dark disc of the true radius with a bright rim `rim` wide inside it, a
 * second disc growing in it from the middle to the rim as the time runs out, `edge` of its radius
 * brighter at its front. It lies `lift` over the floor, `stack` higher as its time runs out, so that of two on one
 * spot the sooner is on top; `step` between its layers.
 */
export const MARK = {
  rim: 0.13,
  edge: 0.16,
  lift: 0.04,
  stack: 0.06,
  step: 0.008,
  base: [0.1, 0.03, 0.34],
  fill: [0.42, 0.14, 1.5],
  front: [1.1, 0.75, 2.6],
  ring: [0.8, 0.45, 2.4],
  /** Its last seconds, over which the fill turns to `hot`: it falls now. */
  last: 0.2,
  hot: [2, 1.8, 3.2],
} as const;

/**
 * The tongues of lightning standing on the rim: flat on the floor a disc 25 m off is three pixels
 * high from a man's eye, and these are what is read there. How many, their height at the start and
 * at the end, their half width at the foot, how far their tip and their kink wander, and how fast
 * (radians a second: a slow sway, no flicker). Past `from` metres they grow with the distance, up to
 * `far` times as high. A violet one behind each widens with it, up to `halo` times as wide: white alone was lost on
 * the pale floor across the hall.
 */
export const TONGUES = {
  n: 9,
  h: [0.25, 1.1],
  from: 9,
  far: 2.4,
  halo: 3,
  w: 0.05,
  sway: 0.12,
  rate: 7,
  rgb: [1, 0.65, 2.7],
  glow: [0.26, 0.05, 1.3],
} as const;

/**
 * The bolt (bolt.ts): `life` seconds, from `high` metres over its foot (out of the view of a
 * man 25 m off: it comes from the sky, its end never seen), its top leaning `lean` of
 * the way to the Dictator, in `n` kinks of at most `jag` metres; its layers as [half width, colour],
 * a halo under a core, and `forks` branches of `twigs` steps `reach` metres each.
 */
export const BOLT = {
  life: 0.25,
  high: 32,
  lean: 0.5,
  n: 20,
  jag: 0.55,
  layers: [
    [0.13, [0.5, 0.24, 2]],
    [0.05, [2.4, 2.1, 3.4]],
  ] as [number, number[]][],
  forks: 3,
  twigs: 3,
  reach: 0.9,
};

/**
 * Where it strikes, over the bolt's life: a ring of light leaving the rim, `out` metres past it,
 * `wide` across, and a disc of light of `core` metres shrinking away. No light over the screen.
 */
export const FLASH = {
  out: 0.6,
  wide: 0.4,
  core: 1.2,
  ring: [0.9, 0.5, 2.6],
  rgb: [2.2, 1.9, 3.2],
} as const;

/** The sparks it throws: how many, for how long, their speed out and up (m/s), their half size and colour. */
export const SPARKS = {
  n: 10,
  life: 0.55,
  out: 4.5,
  up: 5,
  fall: 12,
  size: 0.035,
  rgb: [1.6, 1.2, 3],
} as const;

/** The scorch it leaves: `life` seconds, cooling from `hot` to `cold` in `cool`, shrinking away over the last `gone`; its points between two radii. */
export const SCORCH = {
  life: 1.8,
  cool: 0.7,
  gone: 0.5,
  r: [0.45, 0.95],
  points: 14,
  hot: [1.5, 0.5, 0.9],
  cold: [0.025, 0.02, 0.035],
} as const;

/**
 * The shock wave of his RISE (wave.ts): out to the rule's reach in `out` seconds, gone in `life`; a
 * band `band` wide on the floor behind a jagged crest `crest` high, in `sides` segments.
 */
export const WAVE = {
  out: 0.4,
  life: 0.55,
  band: 1.1,
  crest: 0.75,
  sides: 48,
  lift: 0.05,
  tail: [0.12, 0.04, 0.4],
  front: [0.8, 0.45, 2.4],
  top: [2, 1.8, 3.2],
} as const;

/** Falls kept at once (their bolt, sparks and scorch): the rake's rows come faster than a scorch goes. */
export const FALLS_MAX = 32;
