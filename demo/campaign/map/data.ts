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
  deep: ['#102230', '#142b3b', '#193549', '#204259'],
  sea: ['#224151', '#294c5e', '#315a6c', '#3c697c', '#497c8d'],
  shallow: ['#3c6a75', '#477883', '#55898f', '#679da0', '#7fb4b2'],
  foam: ['#98b0ab', '#c0d1ca', '#f0fbf2'],
  wet: ['#716853', '#827862', '#9b9077'],
  sand: ['#8b7c5f', '#9d8d6e', '#b0a07d', '#c5b590', '#dbcba5', '#f2e3bd'],
  grass: ['#34412f', '#3e4e37', '#4a5b3f', '#576a49', '#667a53', '#778b5f', '#8a9d6e'],
  dry: ['#494534', '#57523d', '#666148', '#787154', '#8b8364', '#a19775'],
  forest: ['#182118', '#1f2a1f', '#263526', '#2e402d', '#384c36', '#445a3f', '#52694a'],
  rock: ['#373531', '#46423d', '#55514c', '#66625c', '#79746d', '#8f8981', '#a9a297'],
  ash: ['#1d1a1b', '#262121', '#2f2929', '#393231', '#443b3a', '#524844', '#615550'],
  ember: ['#3a1a12', '#5a2412', '#7a3414'],
  lava: ['#6a1c08', '#a1320c', '#d4501a', '#f47a28', '#ffb04a'],
  soil: ['#564c3c', '#675b47', '#7a6c54', '#8e7f64', '#a69577'],
  water: ['#274756', '#325563', '#3e6873', '#558189'],
  asphalt: ['#28292e', '#303137', '#393b41', '#44464d', '#51545a'],
  walk: ['#57585c', '#65676b', '#7b7c80'],
  roof: ['#4a4c51', '#55595f', '#63666d', '#70747b', '#80848a', '#92969c', '#a5a9ae'],
  brick: ['#4b3b37', '#5a4842', '#6d564e', '#7f655a', '#947669', '#a9887a'],
  copper: ['#3a4d48', '#47615b', '#56756e', '#678b81', '#7da396'],
  concrete: ['#48494b', '#575859', '#68696b', '#7a7b7d', '#8d8e90', '#a2a3a4', '#babbbc'],
  steel: ['#3a1a16', '#5a261e', '#7a3426', '#984432'],
  white: ['#8c9096', '#a9adb3', '#c6c9cd', '#e0e2e4'],
  stone: ['#3b3842', '#47444f', '#55515d', '#63606c', '#726f7c', '#83808d', '#9794a0', '#aca9b5'],
  moss: ['#3d4934', '#4b593f', '#5f6f4e'],
  basalt: ['#26212c', '#2f2935', '#383141', '#423b4b', '#4d4356', '#584e61', '#63586e'],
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
