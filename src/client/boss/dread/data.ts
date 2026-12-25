// The look of what the Dreadnought fires and what marks the floor in its fight (docs/DREADNOUGHT.md; the user,
// 2026-12-25). Drawn only: the radii, the heights, the speeds and the times are the rules'
// (shared/boss/dread/data.ts). Metres, seconds, linear RGB, over 1 to glow. Its reactor's orange is the colour of all
// it has, red-hot where it hurts; on the yard's pale slabs a dark foot under each light reads first.

/** Segments round its marks, and round its ring. */
export const SIDES = 24;
export const RING_SIDES = 72;

/** Over the floor, metres, so that no two layers are level: the lane and the lines, then what is over them. */
export const LIFT = 0.045;
export const STEP = 0.012;

const DARK = [0.09, 0.02, 0.012] as const;

/**
 * Its laser: a halo, the beam at the rule's own thickness (BEAM.r), a white middle, each a half width and a
 * colour; `from` metres off its axis, where the lens is. Under it on the floor its line, so that its height is read.
 */
export const LASER = {
  from: 0.85,
  layers: [
    [0.17, [1.1, 0.07, 0.02]],
    [0.1, [2.6, 0.5, 0.1]],
    [0.045, [3.4, 2.6, 1.7]],
  ],
  floor: { half: 0.13, core: 0.045, dark: DARK, rgb: [1.3, 0.16, 0.04] },
  /** Its own thickness beats: a second, by how much. */
  beat: [17, 0.12],
  /** What a snapshot's line may be run on by, at most, seconds. */
  ahead: 0.12,
} as const;
/** Told: from when in the wind-up its line shows, thin, at the height it will have; the lens's glow from and to; the streaks it draws in. */
export const LENS = {
  ...{ shows: 0.3, half: 0.022, rgb: [1.8, 0.2, 0.05] },
  ...{ r: [0.06, 0.3], streaks: 7, far: 1.3, takes: 0.42 },
  hot: [3.2, 2.3, 1.3],
  rim: [1.9, 0.3, 0.05],
} as const;
/** The way it will turn: chevrons on the floor round it, how many, how far off it, how big, a second round. */
export const TURNS = {
  n: 5,
  r: 4.6,
  size: 0.5,
  apart: 0.3,
  pace: 1.6,
  rgb: [1.7, 0.32, 0.05],
} as const;
/** What it leaves on a wall or a cover: a line that cools; how many moments, how long, how high, and the spot it is at. */
export const BURN = {
  ...{ moments: 96, life: 1.7, half: 0.075, off: 0.035, gap: 1.1 },
  hot: [2.8, 1.2, 0.25],
  warm: [0.9, 0.09, 0.015],
  cold: [0.035, 0.025, 0.022],
  spot: { r: 0.34, core: 0.17, rim: [1.9, 0.35, 0.05], rgb: [3.4, 2.5, 1.5] },
  every: 0.022,
} as const;

/** The gun told: dashes on the floor down the line its sweep starts from, and the arc it takes; its muzzle's glow, from and to. */
export const AIMS = {
  ...{ from: 1.6, step: 1.2, dash: 0.7, half: 0.085, dark: 0.15, runs: 0.55 },
  ...{ rgb: [1.7, 0.62, 0.06], base: DARK, arcs: 14 },
  glow: { r: [0.05, 0.34], rgb: [2.6, 1.6, 0.6], rim: [1.8, 0.55, 0.07], arms: 3 },
} as const;
/** Its burst: a tracer each SHOT.every, their speed, how long, how thick; they come from the muzzle's side to the rule's line within `joins` metres, at heights from the shins to the chest. */
export const TRACERS = {
  ...{ slots: 12, pace: 85, long: 4.2, half: 0.05, halo: 0.12, joins: 5 },
  y: [0.35, 1.5],
  /** Metres from the eye under which one thins, or it would cover the view as it goes by. */
  near: 10,
  head: [3.4, 2.7, 1.4],
  tail: [1.9, 0.55, 0.06],
  /** What a shot looks along at the walls: under the parapets' top, over what a man steps on. */
  sees: 1.1,
} as const;
export const MUZZLE = {
  points: 7,
  r: [0.3, 0.75],
  ahead: 1.1,
  life: 0.055,
  rgb: [3.4, 2.6, 1.3],
  rim: [2.1, 0.75, 0.08],
} as const;

/** Its marks, its missiles' and its stomp's: a target's four ticks, from outside the rim to inside it; over a missile's a thin light, so high as it is told, that sinks as it comes. */
export const TARGET = {
  ...{ half: 0.09, out: 0.4, in: 0.75 },
  rgb: [2, 0.42, 0.06],
  light: { half: 0.03, high: 3.2, rgb: [2.2, 0.3, 0.05], top: [0.9, 0.06, 0.02] },
} as const;

/** Its missiles: how high it goes, its size, its trail's puffs and their gap. */
export const MISSILE = {
  ...{ up: 8.5, out: 1.6, long: 0.75, r: 0.11, sides: 6 },
  ...{ puffs: 11, gap: 0.042, size: [0.09, 0.34] },
  body: [0.62, 0.66, 0.72],
  nose: [0.75, 0.09, 0.04],
  flame: [3.2, 1.9, 0.6],
  fire: [2.2, 0.75, 0.12],
  smoke: [0.42, 0.42, 0.44],
} as const;
/** One bursts: its shock, just past its mark; what it throws up. */
export const BURST = {
  ...{ out: 0.16, life: 0.32, band: 0.75, crest: 0.5, lift: 0.07 },
  tail: [0.35, 0.09, 0.02],
  front: [1.7, 0.5, 0.06],
  top: [2.8, 1.5, 0.45],
} as const;
export const BURST_PAST = 0.35;
export const BURST_THROWS = { fire: 9, smoke: 6, spark: 8, dust: 5 } as const;

/** The stomp's own shock, out to where it hurts. */
export const STAMP = {
  ...{ out: 0.18, life: 0.36, band: 0.8, crest: 0.35, lift: 0.07 },
  tail: [0.3, 0.2, 0.12],
  front: [0.8, 0.45, 0.16],
  top: [1.5, 0.9, 0.4],
} as const;

/** The ring of its fist: the rule's own radius, half width and height; dark at its foot, hot along its top. */
export const RING = {
  slots: 4,
  floor: [1.5, 0.42, 0.05],
  edge: DARK,
  foot: [0.5, 0.1, 0.02],
  top: [2.9, 1.5, 0.35],
  /** How uneven its crest is, under the rule's height. */
  jag: 0.35,
  /** Dust thrown up along it, a second. */
  dust: 60,
} as const;

/** The cracks a foot or the fist leaves: how many, their kinks, seconds, the last of them it goes over, the glow in them. */
export const CRACKS = {
  ...{ n: 9, kinks: 4, half: 0.1, life: 4, gone: 1.2, cool: 0.9, slots: 6 },
  hot: [2, 0.6, 0.08],
  cold: [0.05, 0.045, 0.045],
} as const;

/** The charge told: its lane as wide as it hurts, a rail each side, chevrons that run down it. */
export const LANE = {
  ...{ from: 1.3, rail: 0.1, gap: 2.4, chevron: 0.55, thick: 0.34, pace: 9, runs: 0.35 },
  base: DARK,
  rgb: [1.8, 0.4, 0.05],
  /** Under way, what is left of it. */
  dim: 0.55,
  most: 32,
} as const;

/** Too hot, it is there to be struck: rings that close on it, `every` seconds, from and to these radii; the same, small and slow, on the bare reactor otherwise. */
export const STRIKE = {
  ...{ every: 0.7, r: [1.5, 0.62], half: 0.06, off: 1.35, y: 2.55, near: 6 },
  rgb: [2.4, 1.5, 0.35],
} as const;
export const PULSE = {
  ...{ every: 1.5, r: [0.42, 0.78], half: 0.035, off: 0.34 },
  rgb: [1.9, 0.72, 0.12],
} as const;
/** Seconds between two puffs: its vents open, its stacks between two attacks for each attack since it vented, its trail as it charges, its wreck. */
export const PUFFS = { vent: 0.03, idle: 0.5, charge: 0.028, stunned: 0.09, wreck: 0.035 } as const;

/** What a hit throws, by PLATE: sparks, and the star that shows, its size and colour: a tick on the armour, a flare on the bare reactor. */
export const STRUCK = {
  life: 0.13,
  points: 6,
  off: 1.05,
  sparks: [4, 7, 14],
  r: [0.16, 0.28, 0.62],
  rgb: [
    [1.1, 1.2, 1.4],
    [2.2, 1.3, 0.4],
    [3.4, 2.2, 0.8],
  ],
} as const;

/** The wave of its rise, and of its reactor's end: the Dictator's times and shape (WAVE), its own colours. */
export const RISING = {
  ...{ out: 0.4, life: 0.55, band: 1.1, crest: 0.75, lift: 0.07 },
  tail: [0.16, 0.05, 0.015],
  front: [1.7, 0.55, 0.07],
  top: [3, 1.8, 0.6],
} as const;
export const BLOWN = { ...RISING, out: 0.7, life: 0.95, band: 2, crest: 1.1 } as const;
export const BLOWN_R = 11;
/** Dead: the small blasts before the last and after, seconds and where on it (to its right, up, ahead); how long it smokes. */
export const DEATH = {
  blasts: [
    [0.06, 0.8, 2.9, 0.3],
    [0.22, -0.7, 2.2, 0.6],
    [0.38, 0.4, 3.4, -0.5],
    [1.0, -0.9, 2.3, -0.2],
    [1.45, 0.7, 1.6, 0.5],
  ],
  smokes: 14,
} as const;

/**
 * What flies: seconds, how fast the air stops it, what it falls by (under 0: it rises), its size as it leaves and
 * at its most, the share of its life from which it shrinks away, its colour then and at its end, `under` of it at
 * its foot; `long`: a streak that long, seconds of its way, not a ball.
 */
export const MOTES = {
  dust: {
    life: 0.9,
    slows: 3,
    fall: 2.2,
    size: [0.1, 0.32],
    goes: 0.35,
    hot: [0.52, 0.5, 0.47],
    cold: [0.5, 0.48, 0.45],
    cools: 1,
    under: 0.72,
    long: 0,
  },
  steam: {
    life: 1.15,
    slows: 1.7,
    fall: -1.1,
    size: [0.08, 0.36],
    goes: 0.4,
    hot: [0.92, 0.93, 0.95],
    cold: [0.62, 0.65, 0.7],
    cools: 1,
    under: 0.76,
    long: 0,
  },
  smoke: {
    life: 2.3,
    slows: 1.1,
    fall: -1.5,
    size: [0.12, 0.44],
    goes: 0.5,
    hot: [1.5, 0.42, 0.06],
    cold: [0.085, 0.078, 0.08],
    cools: 0.16,
    under: 0.55,
    long: 0,
  },
  fire: {
    life: 0.42,
    slows: 4,
    fall: -2,
    size: [0.16, 0.5],
    goes: 0.3,
    hot: [3, 2, 0.8],
    cold: [0.8, 0.12, 0.02],
    cools: 0.8,
    under: 0.7,
    long: 0,
  },
  spark: {
    life: 0.42,
    slows: 1.4,
    fall: 11,
    size: [0.03, 0.03],
    goes: 0.4,
    hot: [3.2, 2.2, 0.9],
    cold: [1.4, 0.25, 0.03],
    cools: 1,
    under: 1,
    long: 0.045,
  },
  chip: {
    life: 0.8,
    slows: 0.6,
    fall: 13,
    size: [0.09, 0.09],
    goes: 0.75,
    hot: [0.3, 0.29, 0.28],
    cold: [0.26, 0.25, 0.24],
    cools: 1,
    under: 0.5,
    long: 0,
  },
} as const;
/** The most that fly at once; a new one writes over the oldest. */
export const MOTES_MAX = 420;
