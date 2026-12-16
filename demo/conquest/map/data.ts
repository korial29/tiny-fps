// The conquest's map (the user, 2026-12-16): the dictator's planet seen from above, split into
// the territories the factions fight over, after the Dune 2000 campaign map but all tiny-fps's
// own: Highline's megacity, Landfall's coast, Tranquility's moon, Seraphfall's rift and the
// dictator's palace on its volcano. Drawn as a war table's view from orbit, not a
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

/** Downtown Highline, the megacity's heart: a plaza amid the towers. */
export const DOWNTOWN: Pt = { x: 110, y: 215 };
/** The ruined castle on Seraphfall's island of rock, in the rift's lava. */
export const CASTLE: Pt = { x: 330, y: 105 };
/** The dictator's palace on its volcano: the point before its gate. */
export const PALACE_SITE: Pt = { x: 120, y: 92 };

/** The launch pad on the planet, below the moon: Landfall's way up to Tranquility. */
export const PAD: Pt = { x: 446, y: 232 };

/** The moon in the space corner, large enough to hold Tranquility's three sectors: its centre and radius. */
export const MOON = { x: 546, y: 64, r: 52 };

/**
 * The space in the north east corner, past the planet's rim: a disc of this centre and radius.
 * The planet's air glows along its edge for RIM_GLOW pixels.
 */
export const SPACE = { x: 645, y: -64, r: 221 };
export const RIM_GLOW = 8;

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

/** The overlays' colours: the moving lights, the routes, the highlight of a target (the UI's orange). */
export const PAL = {
  outline: '#0b0a0d',
  starDim: '#4a5670',
  shimmer: '#c7dcd8',
  windowOff: '#1d1e22',
  lavaHi: '#ffd070',
  beacon: '#ff3a2a',
  ember: '#ffb04a',
  swirl: '#ffd59a',
  route: '#f4ead0',
  lit: '#ffffff',
  target: '#f7782a',
  hatch: '#ffd08a',
  /** The crests' plates: dark, a capital's framed in light; their shadow. */
  plate: 'rgba(11, 10, 13, 0.78)',
  frame: '#f4ead0',
  shadow: 'rgba(0, 0, 0, 0.4)',
} as const;

/** A crest's cell, in map pixels (its 11 x 12 cells make a 22 x 24 shield), and its plate's margin. */
export const CREST_CELL = 2;
export const CREST_PAD = 2;

// The conquest's territories drawn on the world (src/client/conquest/data.ts names them): Highline
// splits the megacity, Landfall the coast, Tranquility the moon's disc, Seraphfall the rift and its
// rim; the palace stands alone on its volcano, locked.

/**
 * Highline's and Landfall's territories grow round these seeds: each land pixel goes to the
 * nearest seed, the distance bent by noise so borders wander like a coast. Past SEED_REACH from
 * every seed the land is no one's.
 */
export const SEEDS: Readonly<Record<string, readonly Pt[]>> = {
  'cinder-roof': [
    { x: 110, y: 175 },
    { x: 215, y: 150 },
  ],
  'antenna-row': [{ x: 268, y: 222 }],
  'gutter-mile': [
    { x: 60, y: 262 },
    { x: 160, y: 270 },
    { x: 240, y: 286 },
  ],
  'salt-flats': [
    { x: 352, y: 224 },
    { x: 430, y: 214 },
  ],
  'wreck-point': [
    { x: 325, y: 284 },
    { x: 395, y: 282 },
  ],
  'driftwood-cove': [
    { x: 525, y: 250 },
    { x: 565, y: 195 },
    { x: 480, y: 288 },
  ],
};
export const SEED_REACH = 92;
/** How far the noise bends the distance to the seeds, in pixels. */
export const SEED_WARP = 30;

/** Seraphfall's territories: the rift and the scorched land round it, to this wobbling ellipse. */
export const SERAPH_RIM = { x: 330, y: 106, rx: 98, ry: 62 };
/** Inside this value of the rift's blob (its disc's inner edge) lies the castle's abyss: Ash Chapel. */
export const SERAPH_CORE = 0.8;
/** The rim splits along a line through the rift tilted by this slope: north Broken Nave, south Bell Ruins. */
export const SERAPH_TILT = 0.2;

/** The volcano under the palace, to this value of its blob, is the dictator's locked ground. */
export const PALACE_REACH = 1;

/**
 * Tranquility's sectors round the moon's centre, each from its angle (degrees, y down, 0 east)
 * to the next one's: Dust Basin faces the coast, Silent Ridge the rift, Crater Rim the east.
 */
export const MOON_SECTORS: readonly { id: string; from: number }[] = [
  { id: 'dust-basin', from: 45 },
  { id: 'silent-ridge', from: 150 },
  { id: 'crater-rim', from: 285 },
];

/**
 * The links between territories that share no border, drawn as dotted routes: from a point of
 * the first to a point of the second. Landfall reaches the moon from its launch pad and its
 * wrecks; the moon looks down on the rift.
 */
export const LINKS: readonly { a: string; b: string; from: Pt; to: Pt }[] = [
  {
    a: 'salt-flats',
    b: 'crater-rim',
    from: { x: PAD.x + 6, y: PAD.y - 22 },
    to: { x: 580, y: 92 },
  },
  { a: 'wreck-point', b: 'dust-basin', from: { x: 372, y: 270 }, to: { x: 528, y: 104 } },
  { a: 'silent-ridge', b: 'broken-nave', from: { x: 503, y: 52 }, to: { x: 398, y: 72 } },
  { a: 'silent-ridge', b: 'bell-ruins', from: { x: 503, y: 76 }, to: { x: 410, y: 132 } },
];

/**
 * The territories' overlay: alphas out of 255 and colours. Ownership reads at a glance from
 * anywhere in a territory (the user, 2026-12-16, after Dune's campaign map): a wash of about 40 %
 * over the whole of it, a 2-pixel border; a neutral one untinted inside a grey dashed line.
 */
export const TINT = {
  outline: '#0b0a0d',
  /** A neutral territory's dashed line: the dashes, the gaps between them. */
  neutral: '#c9ccd2',
  neutralLine: 230,
  neutralGap: 150,
  /** An owned territory's border, in pixels, and the shade line inside it. */
  border: 2,
  shade: 170,
  /** The wash along the border and inside: its two dither levels' alpha, the share (of 16) at the first. */
  edgeWash: [140, 108, 8],
  veil: [108, 80, 8],
  /** Pixels in from the border where the wash is denser. */
  band: 7,
} as const;

/**
 * A replay's pace, in seconds a change: the arrow drawn from the attacker (an enemy's change
 * only), the new colour spreading from the border, a pause before the next change.
 */
export const REPLAY = { arrow: 0.5, spread: 1, hold: 0.35, lead: 0.3 } as const;

/** The offered targets flash this many times a second. */
export const FLASH_RATE = 1.6;

/** A raid's arrow comes in from this far away, out of the wild. */
export const RAID_REACH = 48;
