// The campaign's overworld map (the user, 2026-12-16): the dictator's planet seen from above, a
// path of dots from stage to stage, the class's hero walking it after each win, and the
// dictator's palace at the end. In the spirit of the classic console overworlds, every tile,
// sprite, colour and place is tiny-fps's own. The numbers here are the map's tuning.

/** The canvas, in map pixels: scaled up by a whole number, never smoothed. */
export const W = 320;
export const H = 180;

/** A point on the map, in map pixels. */
export interface Pt {
  x: number;
  y: number;
}

/**
 * Where each stage stands, in STAGES' order, then the palace: Highline's rooftops in the south
 * west, Landfall's beach on the south coast, Tranquility on the moon over the eastern launch pad,
 * Seraphfall's ruins in the north, and the palace on its volcano in the north west.
 */
export const NODES: readonly Pt[] = [
  { x: 54, y: 126 },
  { x: 150, y: 146 },
  { x: 282, y: 32 },
  { x: 176, y: 56 },
  { x: 64, y: 44 },
];

/** The launch pad on the planet, below the moon: the path to Tranquility rises from it. */
export const PAD: Pt = { x: 238, y: 124 };

/** The moon in the space corner: its centre and radius. */
export const MOON = { x: 284, y: 30, r: 21 };

/**
 * The space in the north east corner, past the planet's rim: a disc of this centre and radius.
 * The planet's limb glows along its edge for RIM_GLOW pixels.
 */
export const SPACE = { x: 344, y: -34, r: 118 };
export const RIM_GLOW = 4;

/**
 * The legs between the nodes: leg i goes from NODES[i] to NODES[i + 1], through these corners.
 * Each starts and ends on its nodes.
 */
export const LEGS: readonly (readonly Pt[])[] = [
  [NODES[0], { x: 96, y: 126 }, { x: 96, y: 146 }, NODES[1]],
  [
    NODES[1],
    { x: 204, y: 146 },
    { x: 204, y: 124 },
    PAD,
    { x: 250, y: 98 },
    { x: 262, y: 70 },
    { x: 274, y: 48 },
    NODES[2],
  ],
  [NODES[2], { x: 256, y: 50 }, { x: 228, y: 60 }, { x: 204, y: 60 }, { x: 190, y: 56 }, NODES[3]],
  [NODES[3], { x: 150, y: 56 }, { x: 150, y: 40 }, { x: 110, y: 40 }, { x: 98, y: 44 }, NODES[4]],
];

/** Pixels between two dots of a path. */
export const DOT_GAP = 6;
/** No dot this close to a node: the node's plate stands there. */
export const DOT_CLEAR = 6;

/** The walk after a win: a pause while the flag goes up, then the hero at this speed. */
export const WALK_DELAY = 0.7;
/** Map pixels a second. */
export const WALK_SPEED = 44;
/** The hero's steps a second while he walks. */
export const STEP_RATE = 7;
/** The current node blinks this many times a second; the idle hero bobs at half of it. */
export const BLINK_RATE = 2;
/** Seconds for the won node's flag to rise. */
export const FLAG_RISE = 0.5;

/**
 * The map's colours: dark space and sea, warm sand, a planet of greens and rust, the dictator's
 * volcano. The UI's orange (#f7782a) marks the node to play.
 */
export const PAL = {
  outline: '#140e14',
  space: '#070a14',
  star: '#cfe0ff',
  starDim: '#5a6a8c',
  rim: '#3d78b8',
  rimHi: '#86c3f0',
  seaDeep: '#0e3352',
  sea: '#16507a',
  seaLight: '#2479a0',
  foam: '#cdeef2',
  shimmer: '#e8fbff',
  sand: '#dcb46e',
  sandDark: '#b98c4c',
  grass: '#4a8a3c',
  grassDark: '#3a7034',
  grassLight: '#69a64a',
  tree: '#226232',
  treeDark: '#143d22',
  treeLight: '#3f8f3e',
  trunk: '#4a3222',
  hill: '#86b052',
  hillLight: '#b4d36a',
  hillDark: '#557a3a',
  street: '#2a303c',
  streetLine: '#4a5262',
  tower: '#56627a',
  towerLight: '#7a88a2',
  roofTeal: '#3f6e74',
  roofTealLight: '#67a2a0',
  roofBrick: '#7a4a44',
  roofBrickLight: '#a86e5a',
  towerDark: '#323a4c',
  window: '#ffd46a',
  windowOff: '#1e2433',
  concrete: '#8a8c90',
  concreteDark: '#5f6268',
  steel: '#c03a2a',
  rocket: '#e8ecf0',
  moon: '#b8b2a2',
  moonLight: '#d8d2c0',
  moonDark: '#8a8476',
  crater: '#77715f',
  stone: '#7a7488',
  stoneLight: '#a59eb4',
  stoneDark: '#4c465c',
  moss: '#4f6b3a',
  ash: '#2c2226',
  ashLight: '#43343a',
  lava: '#ff5a1a',
  lavaHi: '#ffbe40',
  palace: '#3c2f4c',
  palaceLight: '#5d4a72',
  palaceDark: '#241b30',
  banner: '#c8301e',
  gold: '#f2b632',
  dot: '#f6e6b8',
  dotShadow: '#2a1c14',
  wonPlate: '#3fbf5f',
  wonPlateDark: '#1f6a34',
  nowPlate: '#f7782a',
  nowPlateHi: '#ffd08a',
  lockPlate: '#9aa3b0',
  lockPlateDark: '#68717e',
  lockPlateShade: '#434a56',
  flag: '#f7782a',
  pole: '#e8e2d0',
} as const;

export type Colour = keyof typeof PAL;
