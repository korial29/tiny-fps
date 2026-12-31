// The landing's storm (the user, 2026-12-31): its numbers, shared by what is drawn and what is heard.

type Rgb = [number, number, number];

/** When lightning strikes and how it flashes (strikes.ts). */
export const STRIKE = {
  /** Seconds of a slot: one strike at most in each, somewhere in its first `spread` seconds. */
  slot: 11,
  spread: 7,
  /** The share of slots with a strike. */
  chance: 0.75,
  /** Metres from the eye, nearest and farthest, of one not ahead: most are far (the draw is squared from the far end). */
  near: 350,
  far: 3200,
  /**
   * The share of them that stand ahead of the player (the user, 2026-12-31: "will we have thunder with the visible
   * lightning? put some in front of the player's view"): their distances, near enough for the thunder to follow in 1.3
   * to 3.8 s, and the radians either side of his look. The others stand anywhere round him.
   */
  ahead: 0.6,
  close: [450, 1300],
  aside: 0.45,
  /** Seconds from the first stroke to the second, and of the light's decay after each: two pulses at most, no strobe. */
  again: 0.38,
  decay: 0.13,
  /** The second stroke's share of the first. */
  second: 0.6,
};
/** Metres a second the thunder travels. */
export const SOUND_SPEED = 343;

// --- The light under the storm (storm.ts, light.ts) ---

/**
 * The colours the landing is drawn with in place of its sunny ones (Decor.air): a weak white sun behind the clouds, its
 * direction kept, a grey sky a little paler at the horizon, and the rain's haze. By day still: the ambient stays near
 * the sunny map's, so a foe stands out in the shade as he did. `fog`'s last is its density a metre.
 */
export const AIR = {
  sun: [1.5, 1.55, 1.6] as Rgb,
  sky: [
    [0.36, 0.41, 0.47],
    [0.49, 0.54, 0.59],
  ] as [Rgb, Rgb],
  fog: [0.49, 0.54, 0.59, 0.0018] as [number, number, number, number],
};

/**
 * How much a strike lights (photosensitive players: no white screen, two soft pulses): the share of its flash a far one
 * and a near one give, then the most the ambient, and the sky and the haze, gain by a whole one.
 */
export const FLASH = { far: 0.3, near: 1, ambient: 0.5, sky: 0.3 };

/** The clouds: their darkest and palest, how fast they drift, and the light a strike puts in them, its hue and strength. */
export const CLOUDS = {
  dark: [0.19, 0.22, 0.26],
  pale: [0.56, 0.6, 0.64],
  drift: 0.022,
  glow: [0.5, 0.56, 0.75],
};

/** The bolt: metres its foot is under the clouds' base, its colour, metres either side its zigzags go by size, its branches. */
export const BOLT = {
  top: 520,
  rgb: [1.5, 1.6, 2.1],
  bends: [
    [150, 110],
    [52, 34],
    [17, 10],
  ],
  /** Each branch: where it leaves (share of the height), how long it goes down (the same), metres sideways a metre down. */
  branches: [
    [0.78, 0.42, 0.75],
    [0.55, 0.38, -0.9],
    [0.4, 0.24, 0.6],
  ],
};

// --- The sea (swell.ts, sheet.ts, glsl.ts) ---

/**
 * The swell: each wave its length in metres, its heading from +x (the beach) in radians, and its weight; the weights add
 * to 1. Each is a sine squared, so its crests are narrower than its troughs.
 */
export const WAVES = [
  [36, 0.16, 0.4],
  [23, -0.38, 0.28],
  [15, 0.62, 0.19],
  [10.5, -0.95, 0.13],
] as const;
/**
 * How far the sheet goes under and over its level (LIFT over the map's water), metres. In the lanes the barges sail and
 * swimmers cross, never more than 0.16 m over: the deck is 0.3 m over the water, a swimmer's eye 0.25 m. Out past them,
 * a heavy sea.
 */
export const SWELL = {
  lanes: [0.5, 0.16],
  open: [0.95, 1.05],
  /** Metres of water over which it dies away toward the sand: none up to the first, so the waterline does not move. */
  shoal: [0.35, 3.4],
  /** Where the open sea starts and is whole: metres out along -x, then either side of the middle along z. */
  out: [108, 150],
  aside: [48, 85],
  /** Metres from the landing's middle over which it goes flat, where the sheet is too coarse. */
  far: [260, 430],
  /** Flat round an eye at the water's level: from, to (metres off), and metres of height over which that stops. */
  calm: [1.5, 9, 0.7, 1.7],
};
/** The sheet's lines: metres apart by the beach along x and along z, and how much further apart each next one past the lattice. */
export const SHEET = { step: 3, grow: 1.06, reach: 440, rings: [620, 950, 1400] };
/** The storm's sea: in the shallows, out deep, and what a metre of it takes (water.ts), grey-green. */
export const SEA_RGB: [Rgb, Rgb, Rgb] = [
  [0.12, 0.2, 0.19],
  [0.05, 0.095, 0.105],
  [0.75, 0.42, 0.42],
];
/** The drops' rings on the sea: cells a side in metres, rounds a second, and the pixel's size (m) they fade over. */
export const RINGS_ON_SEA = {
  cells: [
    [0.42, 1.5],
    [0.27, 2.1],
    [0.6, 1.1],
  ],
  fade: [0.018, 0.055],
};

// --- The ground (glsl.ts) ---

/** What rain does to what it falls on: the share of its colour left on a face that looks up and on another, and metres its shine fades over. */
export const WET = { up: 0.56, side: 0.8, shine: [30, 70] };

// --- The rain (pass.ts, rain.ts) ---

/** Metres a second a drop falls and is blown: one wind for the whole picture. */
export const RAIN = [3.6, -11, 1.5] as const;
/**
 * The drops, in boxes that go with the eye, each further, sparser and paler: metres a side and high, a streak's length
 * and width, its opacity, how many at High.
 */
export const DROPS = [
  { side: 13, high: 9, long: 0.34, wide: 0.0045, alpha: 0.34, n: 1300 },
  { side: 38, high: 20, long: 0.62, wide: 0.011, alpha: 0.3, n: 2600 },
  { side: 96, high: 42, long: 1.3, wide: 0.026, alpha: 0.24, n: 3000 },
];
/** The splashes round the eye: the box's side, seconds each lasts, its height on the ground and on the sea, how many at High. */
export const SPLASH = { side: 20, life: 0.24, land: 0.035, sea: 0.06, n: 1400 };
/** The rain's own colour, lit by the sky's horizon. */
export const DROP_RGB = [1.35, 1.42, 1.5];
/**
 * The map of what stands over each place (pass.ts), which tells where rain falls: its texels a side, its middle (x, z),
 * its side and the heights it holds, metres.
 */
export const ROOFS = { texels: 1024, at: [83, 60], side: 256, low: -12, high: 70 };

// --- The sunbeam (beam.ts, glsl.ts) ---

/**
 * A break in the clouds over the bunkers (the user, 2026-12-31: "add a ray of sun through the clouds on the bunkers'
 * side, to give a note of hope and point at the objective"), still in the world. `foot`: the crest between the two
 * bunkers and the command post. `up`: the way to the gap, which hangs inland over the hill, `high` metres over the sea,
 * so that it is in view from the barges and the sand; the map's sun stands over the sea instead, too high for them to
 * see, so the light the beam lays down (`pool`) is a warm wash with no shadow of its own that would tell. Every level of Details has it.
 */
export const BEAM = {
  foot: [120, 33, 60] as Rgb,
  up: [0.4, 0.8, -0.52] as Rgb,
  high: 125,
  /** Each ray: metres aside of the foot (x, z), its radius, the most it covers of a pixel. */
  rays: [
    [0, 0, 17, 0.5],
    [-6, 27, 6, 0.4],
    [10, -31, 9, 0.42],
  ],
  rgb: [1, 0.8, 0.47] as Rgb,
  /**
   * How much lighter what it falls on is, by channel: the cliffs' faces whole, the one warm place of the picture from a
   * barge, the ground the share `floor`, for the crest's men to stand out; and the metres round its axis over which that fades out.
   */
  pool: [1.45, 0.92, 0.26] as Rgb,
  floor: 0.5,
  wide: [28, 60],
  /** It lies on the hill's top third, over these heights, not on the sand under it. */
  above: [13, 25],
  /** The gap: its radius (m), the sky seen in it and its clouds' lit rim. */
  gap: 44,
  sky: [1.1, 0.98, 0.76] as Rgb,
  rim: [0.3, 0.23, 0.13] as Rgb,
  /** The rays go out as the eye comes near their axis: from, to, in radii, so that one who stands in them sees no veil. */
  near: [1.15, 2.4],
  /** Its slow breathing: the share it moves by, and radians a second. */
  breath: [0.12, 0.35],
};
