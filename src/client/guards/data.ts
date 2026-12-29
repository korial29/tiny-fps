// The Dictator's guards (guards/; the user, 2026-12-29, after the two on the ramp of the exile's
// picture): a closed knight's helmet with a narrow slit and a low gold crest, black plates edged in
// gold, a deep purple tabard and cape. Worn over the marine's own body and suit of plates. Metres in
// the rest pose, y up, -z ahead, +x his right; the right side's pieces, the left's mirror them. Each is
// made round its joint's rest place (draw.ts). Turns are degrees from the front, + to his right.
import { COLOR as HIS } from '../dictator/data';
import { COVER } from '../armor/regions/types';
import { JOINT as J } from '../rig';

/** His master's gold and leather (dictator/data.ts), his own black and purple (linear colours). */
export const COLOR = {
  gold: HIS.gold,
  leather: HIS.leather,
  sole: HIS.sole,
  /** The plates: black steel, a little blue. */
  plate: [0.08, 0.083, 0.096],
  /** The suit under them. */
  under: [0.026, 0.026, 0.031],
  /** The slit, the breaths, the inside of a plate. */
  dark: [0.004, 0.004, 0.005],
  /** The cloth, and its lining. */
  purple: [0.26, 0.042, 0.46],
  lining: [0.075, 0.016, 0.14],
};

/** The marine's plates under his own (armor/): all of them, and no combat helmet. */
export const RANKED = { cover: COVER.ALL, helmet: false };

/** How deep a plate's border goes in. Its gold edge is flush: 4 mm proud of it cost a quarter more vertices for a pixel or two. */
export const EDGE = 0.012;

/**
 * The helmet, by height: [y, half across, ahead, behind]; `keel` how far the visor's middle juts out
 * at each of those heights. The slit's foot and top; the gold round it `frame` wide, over it `brow`.
 */
export const HELM = {
  shape: [
    [1.522, 0.094, 0.104, 0.1],
    [1.545, 0.099, 0.113, 0.106],
    [1.585, 0.106, 0.122, 0.114],
    [1.63, 0.112, 0.126, 0.121],
    [1.665, 0.115, 0.126, 0.125],
    [1.7, 0.115, 0.123, 0.126],
    [1.74, 0.111, 0.115, 0.122],
    [1.78, 0.098, 0.099, 0.108],
    [1.812, 0.076, 0.075, 0.084],
    [1.834, 0.046, 0.045, 0.052],
    [1.843, 0.002, 0.002, 0.002],
  ],
  keel: [0.012, 0.02, 0.028, 0.03, 0.026, 0.016, 0.006, 0, 0, 0, 0],
  rim: 0.016,
  slit: [1.662, 1.678],
  frame: 0.009,
  brow: 0.018,
  /** Half the nose's gold strip, the slit's end, its frame's (degrees). */
  nose: 4.5,
  end: [66, 73],
  sunk: 0.014,
  /** The breaths under the slit: each one's edges (degrees), and their heights. */
  breaths: [
    [13, 18],
    [24, 29],
    [35, 40],
  ],
  breath: [1.572, 1.634],
  /** The crest: from the brow over the top to the nape's height, how high and half how wide. */
  crest: { from: 1.69, to: 1.64, high: 0.017, w: 0.009 },
};

/** The scarf round his neck: its middle's height, radii across and fore and aft, its roll; lower ahead by `dip`. */
export const SCARF = { y: 1.508, r: [0.108, 0.113], roll: [0.032, 0.037], dip: 0.028, z: 0.006 };

/** The breastplate, by height: [y, half across, ahead]; how far round it goes, its edges' width, its ridge. */
export const CUIRASS = {
  shape: [
    [1.478, 0.115, 0.15],
    [1.44, 0.148, 0.181],
    [1.39, 0.166, 0.2],
    [1.34, 0.17, 0.202],
    [1.28, 0.164, 0.19],
    [1.22, 0.158, 0.176],
    [1.16, 0.156, 0.168],
    [1.108, 0.162, 0.168],
  ],
  turn: 74,
  square: 0.72,
  rim: 0.016,
  keel: 0.008,
};
/** The scrolls on it: each a gold wire's places (across, height), mirrored; its half width. */
export const SCROLL = {
  w: 0.0055,
  up: 0.006,
  side: [
    [0.006, 1.255],
    [0.016, 1.3],
    [0.042, 1.335],
    [0.074, 1.337],
    [0.086, 1.366],
    [0.066, 1.388],
    [0.048, 1.374],
  ],
  middle: [
    [0, 1.225],
    [0, 1.3],
    [0, 1.4],
  ],
};

/** The belt, and the buckle with his master's sun. */
export const BELT = {
  y: [1.045, 1.1],
  r: [0.177, 0.163],
  z: -0.006,
  buckle: { r: 0.034, rays: 0.052, n: 10, up: 0.012 },
};

/** The two lames round each hip, on the pelvis: [top, foot, across at each, ahead at each], and round from where to where. */
export const FAULD = {
  lames: [
    [1.055, 0.965, 0.182, 0.202, 0.166, 0.186],
    [0.985, 0.9, 0.192, 0.217, 0.176, 0.2],
  ],
  turn: [27, 128],
  rim: 0.015,
};

/** The plates of a thigh, round its own middle line: as FAULD's. */
export const TASSET = {
  lames: [
    [0.9, 0.785, 0.116, 0.126, 0.146, 0.15],
    [0.805, 0.675, 0.117, 0.118, 0.142, 0.137],
  ],
  turn: [-18, 122],
  rim: 0.016,
};

/** A knee's cop: its middle, its radii, how far round and up and down it goes (degrees), its edge's. */
export const KNEE = {
  at: [0.1, 0.49, -0.022],
  r: [0.08, 0.088, 0.1],
  turn: 78,
  tall: 62,
  rim: 13,
  beak: 0.014,
};
/** An elbow's, as a knee's; `way` where it looks. */
export const ELBOW = {
  at: [0.215, 1.18, 0.004],
  r: [0.064, 0.07, 0.072],
  way: 140,
  turn: 80,
  tall: 60,
  rim: 15,
  beak: 0.01,
};

/** A shin's plate, by height: [y, across, ahead]; round the shin's line, half its turn, its edges. */
export const GREAVE = {
  x: 0.1,
  shape: [
    [0.425, 0.076, 0.09],
    [0.36, 0.074, 0.086],
    [0.28, 0.068, 0.078],
    [0.19, 0.062, 0.073],
    [0.1, 0.066, 0.08],
  ],
  turn: 112,
  rim: 0.017,
  keel: 0.012,
};

/** A forearm's: a closed cuff, by height: [y, across, fore and aft]. */
export const BRACER = {
  x: 0.221,
  shape: [
    [1.118, 0.068, 0.072],
    [1.09, 0.062, 0.066],
    [1.02, 0.056, 0.06],
    [0.962, 0.056, 0.057],
  ],
  rim: 0.014,
};

/**
 * A pauldron's three lames round the arm's joint, each part of a round: radii (out, up, fore and aft),
 * from how high to how low it goes (degrees over the level), how far round (from ahead, + out), and the
 * share of the arm's swing it takes. The front stops short of the breast, where the rifle's butt sits.
 */
export const PAULDRON = {
  at: [0.184, 1.458, 0.004],
  lames: [
    { r: [0.128, 0.116, 0.126], tall: [84, 4], turn: [12, 196], ride: 0.3 },
    { r: [0.12, 0.12, 0.118], tall: [28, -26], turn: [26, 176], ride: 0.68 },
    { r: [0.11, 0.128, 0.108], tall: [-6, -52], turn: [34, 166], ride: 0.95 },
  ],
  /** The gold edge at a lame's foot (degrees), and at its ends. */
  rim: [9, 9],
  /** The spike on the first: where (degrees over the level, round), its radius and its length. */
  spike: { tall: 52, turn: 96, r: 0.018, long: 0.055 },
};

/** The rosette on the breast's corner by each shoulder: across, height, ahead, radius. */
export const ROSE = { at: [0.112, 1.418, -0.166], r: 0.021 };

/** What a cloth must stay clear of: from one joint to another, how far round each. */
export type Limb = readonly [a: number, b: number, ra: number, rb: number];

/**
 * A cloth hung on a joint (cloth.ts), by its side away from the body: `way` 1 behind him, -1 ahead.
 * Its top edge at rest: height, half across, how far behind (or ahead) at its middle, and how much
 * nearer at its ends; its length; how much wider its foot is each side; its folds (how many, how
 * deep, a flutter in a run); its cells close up; how far it streams for a metre a second.
 */
export interface Hung {
  joint: number;
  way: 1 | -1;
  y: number;
  half: number;
  z: number;
  curl: number;
  /** How much its ends rise over its middle. */
  rise: number;
  long: number;
  flare: number;
  folds: number;
  deep: number;
  flutter: number;
  cells: readonly [number, number];
  drag: number;
  limbs: readonly Limb[];
}

const LEGS: Limb[] = [
  [J.THIGH_R, J.SHIN_R, 0.166, 0.108],
  [J.THIGH_L, J.SHIN_L, 0.166, 0.108],
  [J.SHIN_R, J.FOOT_R, 0.1, 0.085],
  [J.SHIN_L, J.FOOT_L, 0.1, 0.085],
  [J.FOOT_R, J.TOE_R, 0.095, 0.06],
  [J.FOOT_L, J.TOE_L, 0.095, 0.06],
];

/** The cape, from the shoulders to the calves. */
export const CAPE: Hung = {
  joint: J.CHEST,
  way: 1,
  y: 1.5,
  half: 0.165,
  z: 0.168,
  curl: 0.03,
  rise: 0.012,
  long: 1.2,
  flare: 0.13,
  folds: 5,
  deep: 0.032,
  flutter: 0.03,
  cells: [10, 11],
  drag: 0.075,
  limbs: [
    ...LEGS,
    [J.THIGH_R, J.THIGH_L, 0.192, 0.192],
    [J.PELVIS, J.CHEST, 0.175, 0.155],
    [J.CLAVICLE_R, J.ARM_R, 0.162, 0.14],
    [J.CLAVICLE_L, J.ARM_L, 0.162, 0.14],
    [J.ARM_R, J.FOREARM_R, 0.13, 0.085],
    [J.ARM_L, J.FOREARM_L, 0.13, 0.085],
  ],
};

/** The tabard, from under the belt to the knees. */
export const TABARD: Hung = {
  joint: J.PELVIS,
  way: -1,
  y: 1.052,
  half: 0.07,
  z: 0.172,
  curl: 0.012,
  rise: 0,
  long: 0.58,
  flare: 0.022,
  folds: 3,
  deep: 0.014,
  flutter: 0.012,
  cells: [5, 6],
  drag: 0.05,
  limbs: LEGS,
};

/** How a cloth follows: the seconds its top and its foot take after him, the most it streams, its thickness, the most it sinks for its length as he lies on his face, how much darker a fold's hollow is, its gap over the floor and over a limb. */
export const FOLLOW = {
  top: 0.1,
  foot: 0.32,
  most: 0.95,
  thick: 0.006,
  sink: 0.8,
  shade: 0.55,
  floor: 0.012,
  gap: 0.006,
};
