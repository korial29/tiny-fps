// The campaign's overworld map (the user, 2026-12-16): the dictator's planet seen from above, a
// path of dots from stage to stage, the class's hero walking it after each win, and the
// dictator's palace at the end. In the spirit of the classic console overworlds, every tile,
// sprite, colour and place is tiny-fps's own. Drawn as a war table's view from orbit, not a
// cartoon (the user, 2026-12-16): natural shades lit from the top left, relief, cast shadows.
// The numbers here are the map's tuning.

/** The canvas, in map pixels: scaled up by a whole number of device pixels, never smoothed. 600
 * wide shows at exactly two device pixels a map pixel in a 1200 px column. */
export const W = 600;
export const H = 336;

/** A point on the map, in map pixels. */
export interface Pt {
  x: number;
  y: number;
}

/**
 * The stages' nodes in campaign order: Highline downtown in the megacity, Landfall on the beach,
 * Tranquility on the moon, Seraphfall in the rift, the dictator's palace on its volcano.
 */
export const NODES: readonly Pt[] = [
  { x: 110, y: 215 },
  { x: 290, y: 282 },
  { x: 529, y: 62 },
  { x: 330, y: 105 },
  { x: 120, y: 92 },
];

/** The launch pad on the planet, below the moon: the path to Tranquility rises from it. */
export const PAD: Pt = { x: 446, y: 232 };

/** The moon in the space corner: its centre and radius. */
export const MOON = { x: 532, y: 58, r: 40 };

/**
 * The space in the north east corner, past the planet's rim: a disc of this centre and radius.
 * The planet's air glows along its edge for RIM_GLOW pixels.
 */
export const SPACE = { x: 645, y: -64, r: 221 };
export const RIM_GLOW = 8;

/**
 * The legs between the nodes: leg i goes from NODES[i] to NODES[i + 1], through these corners.
 * Each starts and ends on its nodes; on the ground a road runs under them.
 */
export const LEGS: readonly (readonly Pt[])[] = [
  [
    NODES[0],
    { x: 182, y: 215 },
    { x: 182, y: 257 },
    { x: 230, y: 257 },
    { x: 255, y: 282 },
    NODES[1],
  ],
  [
    NODES[1],
    { x: 370, y: 282 },
    { x: 382, y: 270 },
    { x: 382, y: 240 },
    { x: 397, y: 232 },
    PAD,
    { x: 465, y: 188 },
    { x: 490, y: 132 },
    { x: 512, y: 92 },
    NODES[2],
  ],
  [NODES[2], { x: 480, y: 95 }, { x: 428, y: 115 }, { x: 392, y: 108 }, NODES[3]],
  [NODES[3], { x: 268, y: 105 }, { x: 240, y: 92 }, { x: 190, y: 80 }, { x: 160, y: 92 }, NODES[4]],
];

/** A river from the hills through the megacity's east side to the sea, under its bridges. */
export const RIVER: readonly Pt[] = [
  { x: 246, y: 140 },
  { x: 240, y: 165 },
  { x: 244, y: 195 },
  { x: 254, y: 225 },
  { x: 262, y: 252 },
  { x: 268, y: 278 },
  { x: 272, y: 304 },
];

/** Pixels between two dots of a path. */
export const DOT_GAP = 9;
/** No dot this close to a node: the node's plate stands there. */
export const DOT_CLEAR = 10;

/** The walk after a win: a pause while the flag goes up, then the hero at this speed. */
export const WALK_DELAY = 0.7;
/** Map pixels a second. */
export const WALK_SPEED = 80;
/** The hero's steps a second while he walks. */
export const STEP_RATE = 7;
/** The current node blinks this many times a second; the idle hero bobs at half of it. */
export const BLINK_RATE = 2;
/** Seconds for the won node's flag to rise. */
export const FLAG_RISE = 0.5;

/**
 * The ground's materials, each a ramp of shades from dark to light that the light and the
 * dithering pick from. Rich but natural: a planet seen from orbit in daylight.
 */
export const RAMPS = {
  space: ['#05070c', '#080b13', '#0c111c'],
  air: ['#1b3c62', '#2a5788', '#3f78b0', '#6ca8d8'],
  deep: ['#0a2a45', '#0d3352', '#103e62', '#144a73'],
  sea: ['#145079', '#185c88', '#1d6a97', '#2478a6', '#2c88b3'],
  shallow: ['#1f8a99', '#26a0a8', '#33b4b5', '#4bc7c0', '#6cd8cc'],
  foam: ['#a8d8d4', '#d0eeea', '#f6fffc'],
  wet: ['#7e6a4a', '#8f7a57', '#a38d68'],
  sand: ['#a48a5c', '#b59a68', '#c6ab77', '#d6bc88', '#e4cb98', '#f1dcae'],
  grass: ['#24401f', '#2d4f25', '#38602c', '#457335', '#53853e', '#64984a', '#78ab57'],
  dry: ['#4e4a2a', '#605a33', '#746c3d', '#888048', '#9d9455', '#b3a965'],
  forest: ['#0f2614', '#143019', '#1a3b1f', '#214826', '#29552e', '#336437', '#3e7342'],
  rock: ['#3b3631', '#4a443d', '#5a534a', '#6c6459', '#80776a', '#968c7d', '#aea394'],
  ash: ['#1f1b1d', '#282324', '#312b2b', '#3b3433', '#463d3c', '#544946', '#635652'],
  ember: ['#3a1a12', '#5a2412', '#7a3414'],
  lava: ['#7a1c06', '#b0340a', '#e0561a', '#ff8428', '#ffbc50'],
  soil: ['#5c4630', '#6f5539', '#846645', '#9a7853', '#b08b62'],
  water: ['#1d5a74', '#246a84', '#2e7c94', '#4593a8'],
  asphalt: ['#25272d', '#2d3037', '#363a42', '#41454e', '#4e535c'],
  walk: ['#5c5f66', '#6c6f76', '#82858b'],
  roof: ['#474b53', '#535861', '#61666f', '#6f757e', '#80868e', '#949aa1', '#aab0b6'],
  brick: ['#583a30', '#6a463a', '#7f5546', '#946553', '#aa7762', '#c08a73'],
  copper: ['#2f5a50', '#386b60', '#437e71', '#529384', '#68ab9b'],
  concrete: ['#4a4c4f', '#595b5e', '#6a6c70', '#7c7f83', '#909397', '#a6a9ac', '#bfc1c4'],
  steel: ['#4a1414', '#6e1c1a', '#962620', '#be3a2a'],
  white: ['#8c9096', '#a9adb3', '#c6c9cd', '#e0e2e4'],
  stone: ['#3b3842', '#47444f', '#55515d', '#63606c', '#726f7c', '#83808d', '#9794a0', '#aca9b5'],
  moss: ['#3d5232', '#4b643c', '#5f7a4a'],
  basalt: ['#26212c', '#2f2935', '#383141', '#423b4b', '#4d4356', '#584e61', '#63586e'],
  bronze: ['#3a2a12', '#5a4018', '#7c5a22', '#a07830', '#c49a44', '#e2c06a'],
  moon: ['#2c2a27', '#3d3a35', '#504c45', '#646057', '#79746a', '#8e897d', '#a39e91', '#b8b3a6'],
  mare: ['#2a2825', '#36332f', '#433f39', '#524d46', '#615c54'],
  light: ['#8a6a2a', '#c89a3a', '#f2c862', '#ffe6a0'],
  glass: ['#16263a', '#1d3249', '#26405a', '#30506e', '#3f6585', '#557e9e', '#7099b6', '#93b6cc'],
  metal: ['#2c323d', '#38404c', '#454e5c', '#545e6d', '#646f80', '#788395', '#8f9aab', '#acb6c4'],
  rift: ['#1a0826', '#2e0d40', '#4a145a', '#6e1f6c', '#9a2f62', '#c84a48', '#ec7a34', '#ffb45a'],
  void: ['#040205', '#0b0310', '#150518', '#22081c', '#360c1c', '#4e121c'],
  hell: ['#1c0c0a', '#2a120e', '#3a1812', '#4c2016', '#5e2a1a', '#74361f', '#8c4626'],
} as const;

export type Material = keyof typeof RAMPS;

/** Light comes from the top left; shadows fall towards the bottom right, this many pixels per unit of height. */
export const SHADOW = { dx: 1, dy: 1 };

/** The overlays' colours: the path, the nodes, the flags, the moving lights. The UI's orange marks the node to play. */
export const PAL = {
  outline: '#0b0a0d',
  halo: '#0b0a0d',
  star: '#d6e2f4',
  starDim: '#4a5670',
  shimmer: '#c7dcd8',
  window: '#ffcf70',
  windowOff: '#1d1e22',
  lavaHi: '#ffd070',
  beacon: '#ff3a2a',
  ember: '#ffb04a',
  swirl: '#ffd59a',
  dot: '#f4ead0',
  wonPlate: '#4fb868',
  wonPlateHi: '#9fe0a8',
  wonPlateDark: '#24603a',
  nowPlate: '#f7782a',
  nowPlateHi: '#ffd08a',
  nowPlateDark: '#9a4414',
  lit: '#ffffff',
  lockPlate: '#a8aeb8',
  lockPlateDark: '#6c727c',
  lockPlateShade: '#40454e',
  flag: '#f7782a',
  flagHi: '#ffc890',
  pole: '#e8e2d0',
  rim: '#f2ead8',
  shadow: 'rgba(0, 0, 0, 0.45)',
} as const;
