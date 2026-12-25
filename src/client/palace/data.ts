// The look of the Dictator's palace (shared/palace/ has its brushes): his colours and the numbers
// of what is drawn round them, the stands and their crowd, the columns, the throne, the banners and
// the volcano. Linear RGB. A high-tech fortress, cold and clean, in dark steel with gold and red
// (demo/conquest/map/north.ts paints it so on the conquest's map); the lava's glow is the
// volcano's, below and round it.

/** Flat colours. */
export const C: Record<'gold' | 'red' | 'deep' | 'iron' | 'steel' | 'void', number[]> = {
  /** Polished gold (GILT): the throne, the columns' rings, the spires, the trims. */
  gold: [0.95, 0.66, 0.2],
  /** The Dictator's red: banners, cushions, the carpet's border, the beacons' housings. */
  red: [0.62, 0.05, 0.04],
  /** A darker red for the banners' backs and folds. */
  deep: [0.32, 0.03, 0.03],
  /** Gunmetal: frames, the stands' rails. */
  iron: [0.16, 0.17, 0.2],
  /** Pale steel: the columns' shafts. */
  steel: [0.46, 0.5, 0.56],
  /** Black glass and shadowed doorways. */
  void: [0.03, 0.03, 0.04],
};

/** Glowing colours (layer -2): lava, braziers' fire, the red beacons, the lit gate. */
export const GLOW: Record<'lava' | 'crust' | 'fire' | 'beacon' | 'gate', number[]> = {
  lava: [1.6, 0.42, 0.06],
  crust: [0.5, 0.08, 0.02],
  fire: [2.2, 0.9, 0.2],
  beacon: [2.4, 0.12, 0.06],
  gate: [1.6, 1.15, 0.6],
};

/**
 * The stands round the east and west galleries: TIERS steps of `deep` metres rising `rise` each from
 * the bounding wall's top (shared/palace/data.ts BOUND_TOP), along the hall from `z0` to `z1`, a back
 * wall `back` metres over the last tier.
 */
export const STANDS = { tiers: 6, deep: 2, rise: 1.1, z0: -40, z1: 32, back: 4 } as const;

/**
 * The crowd on the stands: one figure every `gap` metres along a tier, `empty` of the places left
 * free; their clothes drawn from CLOTHES, their skin from SKINS. Each has two arms hanging from
 * `shoulder` (times its size) down `arm` metres, `reach` out from its middle, `thick` their radius;
 * the vertex shader raises them (CHEER).
 */
export const CROWD = {
  gap: 0.9,
  empty: 0.14,
  shoulder: 1.3,
  arm: 0.6,
  reach: 0.21,
  thick: 0.045,
} as const;

/**
 * How the crowd moves, all in the vertex shader (palace/crowd.ts; the user, 2026-12-19: the stands
 * alive, each spectator on its own phase, arms up now and then, standing, jumping and waving when
 * excited, a wave round the stands at the win). Metres and radians: `sway` side to side and `lean`
 * toward the hall a metre up (a 7 cm sway at the head, calm), `bob` up and down, `slump` the share
 * of its height a calm one sags, `jump` how high an excited one jumps (times the excitement
 * squared), `up` the share of the time an arm is up when calm (all but 10 % at 1), `raise` the angle
 * of a raised arm from hanging, `wave` how far it waves (calm, and more with the excitement). The
 * wave (`ola`): its speed round the stands in m/s, its width in metres, how many laps it runs, how
 * high it lifts a spectator.
 */
export const CHEER = {
  sway: 0.04,
  lean: 0.015,
  bob: 0.03,
  slump: 0.05,
  jump: 0.22,
  up: 0.2,
  raise: 2.6,
  wave: 0.12,
  ola: { speed: 20, width: 4.5, laps: 2, lift: 0.35 },
} as const;

/** The crowd's uniforms: the regime's greys and olives, a few of his red. */
export const CLOTHES: number[][] = [
  [0.22, 0.24, 0.27],
  [0.3, 0.31, 0.27],
  [0.18, 0.2, 0.17],
  [0.36, 0.36, 0.38],
  [0.26, 0.22, 0.18],
  [0.5, 0.06, 0.05],
];

export const SKINS: number[][] = [
  [0.75, 0.52, 0.38],
  [0.55, 0.36, 0.24],
  [0.36, 0.22, 0.14],
  [0.82, 0.62, 0.48],
];

/**
 * The drawn fluted column round each shaft's ghost box (shared/palace/data.ts COLUMNS.shaft 0.6):
 * its radius at the flutes' ridges, the box's corner (0.85 m out) inside even their dips, so no
 * shot stops on air.
 */
export const SHAFT_R = 0.92;

/** The shafts' flutes: `n` round, `dip` deep. */
export const FLUTES = { n: 24, dip: 0.05 } as const;

/** The braziers on the columns: the bowl's radius and the flame's height. */
export const BRAZIER = { r: 1, flame: 1.4 } as const;

/**
 * The banners hung down the tower's face over the great stair: how many, their width, and their top and
 * foot heights (over the stair's landing).
 */
export const BANNERS = { n: 3, w: 1.6, top: 9.4, foot: 4.2 } as const;

/** The four corner towers outside the hall: their radius, height and the spire over them. */
export const TOWERS = { r: 3.6, h: 20, spire: 12, x: 33, z: [-48, 39] } as const;

/**
 * The volcano round the palace: its plateau to `rim` metres from the hall's middle at the floor's
 * level less `drop`, then its flank down to `foot` metres at `far` out; the caldera's lava lake north
 * of the tower, `lake` round its middle, `down` metres under the floor.
 */
export const VOLCANO = {
  rim: 70,
  drop: 1,
  far: 420,
  foot: 260,
  lake: { x: 0, z: -170, r: 80, down: 60 },
} as const;

/**
 * The far ranges round the volcano, seen over the stands from the floor: a ring of peaks from `r0`
 * to `r1` metres out, their crests from `low` to `high` over the floor, `n` of them round, the lava
 * running down `veins` of their gullies.
 */
export const RANGES = { r0: 520, r1: 760, low: 40, high: 150, n: 34, veins: 9 } as const;

/**
 * The throne on the tower (client/palace/throne.ts; the user, 2026-12-19: it must dominate the
 * hall in phase 1): its seat scaled `k` from a man's, under a canopy on four gold posts at
 * x ±`canopy.x`, z `canopy.z`, to `canopy.top`, before the backdrop (shared/palace/data.ts SCREEN)
 * whose great sun has the radius `sun.r` at the height `sun.y`.
 */
export const THRONE = {
  k: 1.7,
  canopy: { x: 3.6, z: [-30.6, -35.9] as [number, number], top: 16.2, deep: 1 },
  sun: { r: 3.8, y: 22.2 },
};

/**
 * The great stair's stones (client/palace/stair.ts; shared/palace/data.ts STAIR): courses
 * `course` high from the foot (two steps; what is left at the top a thinner one) of stones about
 * `long`, a step's `step`, each joint shifted by up to `jitter` of a stone and the
 * courses staggered by half; edges cut `bevel` deep; the texture `k` a metre.
 */
export const MASONRY = {
  course: 0.8,
  long: 1.6,
  step: 2.4,
  jitter: 0.16,
  bevel: 0.035,
  k: 0.5,
} as const;

/** The carpet up the stair: half its width and its gold edges', as on the floor (hall.ts). */
export const RUNNER = { half: 1.5, edge: 0.08, lift: 0.02, rod: 0.025 } as const;
