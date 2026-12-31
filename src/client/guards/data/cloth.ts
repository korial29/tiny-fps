// The guards' cape and tabard (cloth.ts; data/look.ts for the axes).
import { JOINT as J } from '../../rig';
import { LOOKS } from './look';
import type { Look } from './look';

/** What a cloth must stay clear of: from one joint to another, how far round each. */
export type Limb = readonly [a: number, b: number, ra: number, rb: number];

/**
 * A cloth hung on a joint (cloth.ts), by its side away from the body: `way` 1 behind him, -1 ahead.
 * Its top edge at rest: height, half across, how far behind (or ahead) at its middle, and how much
 * nearer at its ends, or a yoke; its length; how much wider its foot is each side; its folds (how many, how
 * deep, a flutter in a run); its cells close up; how far it streams for a metre a second.
 */
export interface Hung {
  joint: number;
  way: 1 | -1;
  y: number;
  half: number;
  z: number;
  curl: number;
  /** What of it is laid on the plates, not hung: its rows down from its top edge, each its height, half across, how far behind at its middle and at its ends. */
  yoke?: readonly (readonly [y: number, half: number, middle: number, end: number])[];
  long: number;
  flare: number;
  folds: number;
  deep: number;
  flutter: number;
  cells: readonly [number, number];
  drag: number;
  /** The width of its gold hem, 0 for none. */
  hem: number;
  limbs: readonly Limb[];
  /** How much further a knee bent square reaches: the top of its shield stands off the shin. */
  bent: number;
}

/** His legs: how far round the plates of a thigh and a knee they are on that side. */
const legs = (thigh: number, knee: number): Limb[] => [
  [J.THIGH_R, J.SHIN_R, thigh, knee],
  [J.THIGH_L, J.SHIN_L, thigh, knee],
  [J.SHIN_R, J.FOOT_R, knee, 0.115],
  [J.SHIN_L, J.FOOT_L, knee, 0.115],
  [J.FOOT_R, J.TOE_R, 0.118, 0.1],
  [J.FOOT_L, J.TOE_L, 0.118, 0.1],
];

/**
 * The cape, from the shoulders to the calves. Its yoke (the user, 2026-12-30: the cape tucked under the pauldrons) comes from inside
 * the scarf at its middle and from under the pauldrons at its ends: over the back, and within 0.138 m of the shoulder,
 * a dome's inside, as low as a dome comes when the arm it rides on is raised ahead. From its last row on it hangs.
 */
const CAPE: Hung = {
  joint: J.CHEST,
  way: 1,
  y: 1.5,
  half: 0.185,
  z: 0.125,
  curl: 0.033,
  yoke: [
    [1.5, 0.17, 0.125, 0.092],
    [1.455, 0.178, 0.152, 0.112],
    [1.385, 0.185, 0.17, 0.1],
  ],
  long: 1.2,
  flare: 0.225,
  folds: 6,
  deep: 0.04,
  flutter: 0.03,
  hem: 0,
  cells: [13, 12],
  drag: 0.075,
  bent: 0,
  limbs: [
    ...legs(0.17, 0.115),
    [J.THIGH_R, J.THIGH_L, 0.2, 0.2],
    [J.PELVIS, J.CHEST, 0.18, 0.182],
    [J.CHEST, J.NECK, 0.182, 0.168],
    [J.CLAVICLE_R, J.ARM_R, 0.172, 0.172],
    [J.CLAVICLE_L, J.ARM_L, 0.172, 0.172],
    [J.ARM_R, J.FOREARM_R, 0.16, 0.105],
    [J.ARM_L, J.FOREARM_L, 0.16, 0.105],
  ],
};

/** The tabard, from under the buckle to under the knees. */
const TABARD: Hung = {
  joint: J.PELVIS,
  way: -1,
  y: 1.048,
  half: 0.075,
  z: 0.18,
  curl: 0.012,
  long: 0.7,
  flare: 0.035,
  folds: 3,
  deep: 0.014,
  flutter: 0.012,
  hem: 0,
  cells: [5, 7],
  drag: 0.05,
  limbs: legs(0.17, 0.135),
  bent: 0.045,
};

/** The cloths of `look`: the cape, then the tabard. */
const clothsOf = ({ cape, hem }: Look): readonly Hung[] => [
  { ...CAPE, ...cape, hem },
  { ...TABARD, hem: hem * 0.8 },
];
export const CLOTHS = { guard: clothsOf(LOOKS.guard), chief: clothsOf(LOOKS.chief) };

/** How a cloth follows: the seconds its top and its foot take after him, the most it streams, its thickness, the most it sinks for its length as he lies on his face, how much darker a fold's hollow is, its gap over the floor and over a limb. */
export const FOLLOW = {
  top: 0.1,
  foot: 0.32,
  most: 0.95,
  thick: 0.006,
  /** How proud of the cloth its hem lies. */
  hem: 0.003,
  sink: 0.8,
  shade: 0.55,
  floor: 0.012,
  gap: 0.006,
  /** The most a yoke's end goes ahead with a shoulder, and how far inwards for each metre more. */
  ahead: 0.02,
  inwards: 0.56,
};

/**
 * Their chief’s cloths, by how fast he turns in his whirl: metres a second they stream away from him, at their top and their foot, and after him.
 * `blow`: how much of it his cape has all through a special, clear of his hips' plates as they wind up and drop.
 */
export const FLUNG = { top: 1.6, foot: 5.2, after: 2.6, blow: 0.4 };
