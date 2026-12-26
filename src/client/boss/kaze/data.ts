// The look of what Kazehime throws and blows (docs/KAZEHIME.md; the user, 2026-12-25). Drawn only: the places, the
// sizes, the speeds and the times are the rules' (shared/boss/kaze/). Metres, seconds, linear RGB, over 1 to glow.
//
// One colour a word, the same all through the fight: ICE lies flat, jump it; ROSE stands upright or comes at you, step
// aside; JADE is where to go (a door, a column, the eye, the lee of a cover); GOLD is there to be struck.
import type { Motes as Flying } from '../storm/motes';

export const ICE = [0.35, 1.35, 1.9] as const;
export const ICE_DIM = [0.1, 0.46, 0.7] as const;
export const ROSE = [1.75, 0.16, 0.3] as const;
export const ROSE_DIM = [0.62, 0.04, 0.09] as const;
export const JADE = [0.4, 1.75, 0.85] as const;
export const JADE_DIM = [0.1, 0.62, 0.3] as const;
export const GOLD = [2.4, 1.5, 0.35] as const;
export const WHITE = [1.5, 1.7, 1.8] as const;

/** Segments of a round mark, of the wheel, of the storm's circle. */
export const SIDES = 24;
export const WHEEL_SIDES = 96;
export const EYE_SIDES = 120;

/** Over the floor, metres, so that no two layers are level. */
export const LIFT = 0.045;
export const STEP = 0.01;

/** Throws, updrafts and shrines kept at once: the wire's most, and those just gone. */
export const [GALES, DRAFTS] = [12, 4];

/**
 * A crescent or a feather told and thrown: its way on the floor, rungs across it as wide as a flat one (`rung`), chevrons
 * that part to both sides along an upright one; `runs` seconds till the way is laid; `trails` metres of wind behind it.
 */
export const BLADES = {
  ...{ runs: 0.45, rail: 0.075, core: 0.05, rung: 1.8, part: 3, thick: 0.13, most: 20 },
  ...{ trails: 2.6, streaks: 6, half: 0.035, halo: 0.11 },
  /** How far under its end it thins away. */
  goes: 1.2,
  /** Slices a cover may cut out of a flat one. */
  slices: 9,
} as const;

/** The wheel: its blades lean `lean` of a side ahead, one `wide` of a side; its floor band; its doors' posts and the way through them, `ahead` metres. */
export const RINGS = {
  ...{ lean: 0.8, wide: 0.95, post: 0.07, ahead: 3.4, chevrons: 3 },
  foot: [0.75, 0.04, 0.12],
  top: [1.9, 0.5, 0.6],
} as const;

/**
 * The storm round the eye. `rim`: the circle on the floor, jade inside its line and dark red out of it, flames of
 * wind `stands` metres high along it, seen from inside where the floor is edge-on. Its wall:
 * `streaks` arcs of wind in `layers` rows `gap` metres apart, up to `high`, each `long` radians, `n` pieces; they run
 * at `pace` m/s. `thins`: metres from the eye under which one goes thin, so that nothing covers the view.
 */
export const STORM = {
  rim: { half: 0.09, out: 0.42, dark: [0.3, 0.015, 0.05], teeth: 0.5, stands: 0.55, wide: 0.05 },
  ...{ streaks: 150, layers: 4, from: 0.45, gap: 1.1, high: 8.5, long: 0.42, n: 5 },
  ...{ pace: 13, half: [0.03, 0.1], climbs: 0.5, thins: 7, leaves: 70 },
  rgb: [
    [0.62, 0.74, 0.86],
    [0.3, 0.36, 0.5],
    [0.17, 0.19, 0.31],
    [0.36, 0.1, 0.2],
  ],
  /** On the floor outside it: arcs that turn with it, `reach` metres out. */
  floor: { n: 60, reach: 13, half: 0.07, rgb: [0.42, 0.5, 0.62], dark: [0.12, 0.1, 0.2] },
  /** What who stands in it sees: the wind past him, and the way back. */
  out: { n: 46, r: 9, high: 3.6, pace: 17, long: 1.5, half: 0.022, arrows: 5, step: 1.3 },
  /** Its next place, as it glides: chevrons that run ahead in it. */
  glide: { n: 3, gap: 0.9 },
} as const;

/** An updraft: its foot, `coils` ribbons that climb it, chevrons that rise in it. */
export const COLUMNS = {
  ...{ coils: 4, n: 16, turns: 1.15, pace: 0.5, half: 0.045, rim: 0.1 },
  ...{ ups: 4, rise: 2.6, wide: 0.4, thick: 0.1, leaf: 0.05, over: 0.7 },
  rgb: JADE,
  low: JADE_DIM,
  pale: [0.75, 1.75, 1.15],
} as const;

/** The gust: streaks and leaves in a box round the eye that wraps, `pace` m/s told and blowing; cloth; the way on the floor; the lee of each cover, hatched. */
export const GUSTS = {
  ...{
    streaks: 110,
    leaves: 70,
    cloths: 7,
    box: 26,
    high: 4.6,
    pace: [5, 19],
    long: [0.5, 2.6],
    half: 0.02,
  },
  rgb: [0.95, 1.05, 1.15],
  dim: [0.4, 0.46, 0.56],
  cloth: { n: 7, long: 0.27, half: 0.12, rgb: [0.62, 0.05, 0.05], back: [0.3, 0.025, 0.03] },
  leaf: [
    [0.8, 0.12, 0.05],
    [0.95, 0.42, 0.08],
    [0.85, 0.88, 0.92],
  ],
  arrows: { n: 14, gap: 4.4, size: 0.42, pace: 6, rgb: [0.85, 1, 1.15] },
  lee: { lines: 7, half: 0.055 },
} as const;

/** Her dive: its lane as wide as it hurts, chevrons down it; what she leaves behind her. */
export const LANE = {
  ...{ rail: 0.09, gap: 2.2, chevron: 0.6, thick: 0.34, pace: 11, runs: 0.3, most: 16, dim: 0.5 },
  base: [0.16, 0.008, 0.03],
  trail: { n: 14, every: 0.022, half: 0.13, life: 0.5 },
} as const;

/** She is there to be struck: rings that close on her, as the Dreadnought's reactor's; small when the eye is `near`. */
export const STRIKE = { every: 0.75, r: [1.8, 0.95], half: 0.055, off: 1.1, near: 6 } as const;

/** What binds a shrine to her: cords that turn round one another, papers that climb them; its guard while its priest is up. */
export const BONDS = {
  ...{
    n: 14,
    cords: 3,
    half: [0.035, 0.022, 0.022],
    turn: 0.17,
    waves: 2.5,
    pace: 1.6,
    up: 2.15,
    sag: 0.9,
  },
  ...{ papers: 6, paper: 0.16, climbs: 0.16 },
  rgb: [ICE, WHITE, ICE_DIM],
  ofPaper: [1.05, 0.98, 0.8],
  ward: { r: 1.05, y: [0.12, 1.1, 2.2], half: 0.03, gaps: 3, pace: 0.7 },
  strike: { y: 1.25, r: [1.25, 0.62] },
  /** Broken: seconds its bond takes to fly back to her, and those its stones lie there; the last of them it sinks. */
  ...{ snaps: 0.35, lies: 4.5, sinks: 1.2, deep: 1.6 },
  /** Raised again: a light over its place. */
  rises: { life: 0.9, high: 7, half: 0.55 },
} as const;

/** What is seen of her own states: a hit on her, her fall, her change into the EYE, her end. */
export const HERSELF = {
  struck: { life: 0.13, points: 6, r: 0.5, rgb: [2.8, 2.9, 3], rim: ICE, leaves: 6 },
  /** Summoned: leaves that come round her. */
  gather: { every: 0.012, r: 5 },
  /** Light out of her cracks: rays from her chest, and her eyes. */
  rays: { n: 9, long: 3.4, half: 0.12, eyes: 0.55, rgb: [2.4, 3, 3.2], tip: [0.3, 1, 1.5] },
  /** Her end: the rays grow for so long, then all of her light leaves at once; leaves go up from her after. */
  death: { rays: 1.1, flash: 0.3, r: 3.4, near: 9, rises: 5, every: 0.05 },
} as const;

/** The shocks: her fall, her change, her end. */
export const FALLS = {
  ...{ out: 0.3, life: 0.5, band: 0.9, crest: 0.45, lift: 0.07 },
  tail: [0.08, 0.22, 0.3],
  front: [0.5, 1.4, 1.8],
  top: [1.7, 2.4, 2.6],
} as const;
export const FALLS_R = 4.5;
export const TURNS = { ...FALLS, out: 0.4, life: 0.6, band: 1.3, crest: 0.9 } as const;
export const ENDS = { ...FALLS, out: 0.8, life: 1.1, band: 2.2, crest: 1.2 } as const;
export const ENDS_R = 13;

/** What flies (storm/motes.ts Kind). */
export const MOTES = {
  leaf: {
    ...{ life: 1.8, slows: 1.3, fall: 1.2, goes: 0.7, cools: 1, under: 0.55, long: 0, spins: 7 },
    size: [0.13, 0.13],
    hot: [0.9, 0.16, 0.06],
    cold: [0.7, 0.24, 0.06],
  },
  /** Leaves that go up. */
  soul: {
    ...{ life: 2.6, slows: 0.9, fall: -1.4, goes: 0.5, cools: 1, under: 0.7, long: 0, spins: 5 },
    size: [0.1, 0.12],
    hot: [1.9, 2.3, 2.4],
    cold: [0.3, 0.9, 1.2],
  },
  paper: {
    ...{ life: 1.6, slows: 2, fall: 2, goes: 0.75, cools: 1, under: 0.6, long: 0, spins: 9 },
    size: [0.14, 0.14],
    hot: [1, 0.95, 0.8],
    cold: [0.8, 0.75, 0.62],
  },
  air: {
    ...{ life: 0.6, slows: 3, fall: -0.4, goes: 0.35, cools: 1, under: 0.8, long: 0 },
    size: [0.07, 0.24],
    hot: [0.78, 0.86, 0.95],
    cold: [0.5, 0.57, 0.68],
  },
  spark: {
    ...{ life: 0.45, slows: 1.4, fall: 7, goes: 0.4, cools: 1, under: 1, long: 0.05 },
    size: [0.028, 0.028],
    hot: [2.2, 2.8, 3],
    cold: [0.25, 0.8, 1.2],
  },
  chip: {
    ...{ life: 0.9, slows: 0.6, fall: 13, goes: 0.75, cools: 1, under: 0.5, long: 0 },
    size: [0.1, 0.1],
    hot: [0.42, 0.42, 0.44],
    cold: [0.34, 0.34, 0.36],
  },
} as const;
/** The most that fly at once; a new one writes over the oldest. */
export const MOTES_MAX = 420;
export type Motes = Flying<keyof typeof MOTES>;
