// The campaign's overworld map (the user, 2026-12-16): the dictator's planet seen from above, a
// path of dots from stage to stage, the class's hero walking it after each win, and the
// dictator's palace at the end. In the spirit of the classic console overworlds, every tile,
// sprite, colour and place is tiny-fps's own. Drawn as a war table's view from orbit, not a
// cartoon (the user, 2026-12-16): natural shades lit from the top left, relief, cast shadows.
// The numbers here are the map's tuning.

/** The canvas, in map pixels: scaled up by a whole number of device pixels, never smoothed. */
export const W = 480;
export const H = 270;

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
  { x: 81, y: 186 },
  { x: 225, y: 222 },
  { x: 423, y: 50 },
  { x: 264, y: 86 },
  { x: 96, y: 68 },
];

/** The launch pad on the planet, below the moon: the path to Tranquility rises from it. */
export const PAD: Pt = { x: 357, y: 186 };

/** The moon in the space corner: its centre and radius. */
export const MOON = { x: 426, y: 46, r: 32 };

/**
 * The space in the north east corner, past the planet's rim: a disc of this centre and radius.
 * The planet's air glows along its edge for RIM_GLOW pixels.
 */
export const SPACE = { x: 516, y: -51, r: 177 };
export const RIM_GLOW = 7;

/**
 * The legs between the nodes: leg i goes from NODES[i] to NODES[i + 1], through these corners.
 * Each starts and ends on its nodes; on the ground a road runs under them.
 */
export const LEGS: readonly (readonly Pt[])[] = [
  [NODES[0], { x: 144, y: 186 }, { x: 144, y: 210 }, { x: 160, y: 222 }, NODES[1]],
  [
    NODES[1],
    { x: 296, y: 222 },
    { x: 306, y: 212 },
    { x: 306, y: 192 },
    { x: 318, y: 186 },
    PAD,
    { x: 372, y: 150 },
    { x: 392, y: 106 },
    { x: 410, y: 74 },
    NODES[2],
  ],
  [NODES[2], { x: 384, y: 76 }, { x: 342, y: 92 }, { x: 300, y: 92 }, { x: 284, y: 86 }, NODES[3]],
  [NODES[3], { x: 226, y: 86 }, { x: 214, y: 74 }, { x: 166, y: 64 }, { x: 132, y: 68 }, NODES[4]],
];

/** A river from the central hills to the bay, under a bridge where the road crosses it. */
export const RIVER: readonly Pt[] = [
  { x: 262, y: 150 },
  { x: 272, y: 166 },
  { x: 284, y: 180 },
  { x: 296, y: 200 },
  { x: 314, y: 210 },
  { x: 330, y: 226 },
  { x: 334, y: 236 },
];

/** Pixels between two dots of a path. */
export const DOT_GAP = 8;
/** No dot this close to a node: the node's plate stands there. */
export const DOT_CLEAR = 9;

/** The walk after a win: a pause while the flag goes up, then the hero at this speed. */
export const WALK_DELAY = 0.7;
/** Map pixels a second. */
export const WALK_SPEED = 64;
/** The hero's steps a second while he walks. */
export const STEP_RATE = 7;
/** The current node blinks this many times a second; the idle hero bobs at half of it. */
export const BLINK_RATE = 2;
/** Seconds for the won node's flag to rise. */
export const FLAG_RISE = 0.5;

/**
 * The ground's materials, each a ramp of shades from dark to light that the light and the
 * dithering pick from. Desaturated and natural: a planet seen from orbit at dusk.
 */
export const RAMPS = {
  space: ['#05070c', '#080b13', '#0c111c'],
  air: ['#1b3350', '#2a4c70', '#3f6c94', '#6c9cc0'],
  deep: ['#0b1a26', '#0e2130', '#11283a', '#153044'],
  sea: ['#16303f', '#1b3a4b', '#214556', '#285062', '#305c6c'],
  shallow: ['#2c5763', '#356570', '#40737a', '#4e8285', '#5f918f'],
  foam: ['#8fa9a4', '#b4c6bf', '#d2ddd4'],
  wet: ['#5c533f', '#6a604a', '#776c55'],
  sand: ['#7d6d50', '#8f7e5e', '#a1906c', '#b3a27c', '#c3b38c', '#d2c39d'],
  grass: ['#1c2618', '#24311e', '#2d3c24', '#37482b', '#425532', '#4f623a', '#5d6f44'],
  dry: ['#2f2c1e', '#3b3725', '#48432d', '#575036', '#665e41', '#766c4c'],
  forest: ['#0d140d', '#121b12', '#172317', '#1d2c1c', '#243522', '#2c3f28', '#36492f'],
  rock: ['#24221f', '#302d29', '#3d3a35', '#4c4842', '#5c5750', '#6e6860', '#827b71'],
  ash: ['#141112', '#1b1717', '#221d1d', '#2a2423', '#332b2a', '#3d3431', '#483d39'],
  ember: ['#3a1a12', '#5a2412', '#7a3414'],
  lava: ['#6a1c08', '#a1320c', '#d4501a', '#f47a28', '#ffb04a'],
  soil: ['#3b3224', '#4a3f2d', '#5a4d37', '#6a5b42', '#7a6a4e'],
  water: ['#1a3644', '#22424f', '#2b505b', '#3a6168'],
  asphalt: ['#17181b', '#1d1e22', '#232529', '#2a2c31', '#32353a'],
  walk: ['#3a3b3e', '#45464a', '#515256'],
  roof: ['#26282c', '#303338', '#3b3e44', '#474a51', '#54575e', '#62666d', '#72767c'],
  brick: ['#2c201d', '#3a2a25', '#4a352e', '#5a4137', '#6b4e42', '#7c5b4d'],
  copper: ['#1f2e2b', '#29403a', '#34514a', '#41635a', '#507569'],
  concrete: ['#3a3b3c', '#48494a', '#57585a', '#67686a', '#77787a', '#88898a', '#9a9b9c'],
  steel: ['#3a1a16', '#5a261e', '#7a3426', '#984432'],
  white: ['#8c9096', '#a9adb3', '#c6c9cd', '#e0e2e4'],
  stone: ['#24222a', '#2e2c35', '#3a3742', '#46434f', '#53505d', '#615e6b', '#716e7a', '#827f8b'],
  moss: ['#26301f', '#303c26', '#3b482d'],
  basalt: ['#120f16', '#18141d', '#1f1a26', '#27212f', '#302838', '#3a3143', '#453a4f'],
  bronze: ['#3a2a12', '#5a4018', '#7c5a22', '#a07830', '#c49a44', '#e2c06a'],
  moon: ['#2c2a27', '#3d3a35', '#504c45', '#646057', '#79746a', '#8e897d', '#a39e91', '#b8b3a6'],
  mare: ['#2a2825', '#36332f', '#433f39', '#524d46', '#615c54'],
  light: ['#8a6a2a', '#c89a3a', '#f2c862', '#ffe6a0'],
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
