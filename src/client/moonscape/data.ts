// Tranquility's ground in numbers (docs/MOON.md): the far ranges, the pebbles, the small craters
// and the rift's walls. The arena's frame and the sky's are in constants.ts. Metres unless said.

// --- ranges.ts ---

/**
 * The ranges on the horizon, all round, past the crater wall: radius from the middle of the play
 * area, height of its highest peak, rows of points from foot to crest, its grey in the sun and in
 * the shade (the nearer darker and sharper, the farther paler and flatter, as the eye expects with
 * no air), seed. Low and dark (the user, 2026-11-12: more discreet): about half their first height
 * and grey.
 * Inside the stars' dome and, from the far side of the bound, the far plane.
 */
export const RANGES = [
  [640, 75, 4, 0.17, 0.02, 3],
  [690, 95, 3, 0.16, 0.03, 5],
  [740, 115, 3, 0.15, 0.04, 8],
];

/** Columns a range is drawn in: three quarters of a degree each, no segment shows on its skyline. */
export const RANGE_COLS = 480;

// --- pebbles.ts ---

/** The pebbles' three sizes, metres across: the largest is under a step's height, a body walks through any of them. */
export const PEBBLES = [0.08, 0.2, 0.45];

// --- craters.ts and glsl.ts: the craters but the relief's own ---

/**
 * The smallest radius of a crater, metres, the shader's and the modelled ones (the user, 2027-01-02:
 * craters must be big, none of a pixel; they were 0.3 and 0.6 m).
 */
export const CRATER_MIN = 1.5;
/**
 * The arena's modelled craters: `count` at most (the user, 2027-01-02: bigger, so fewer; they were
 * 72), up to `max` in radius, the sizes spread by the power `rare` (many small, few large), each given `tries` places in the zones of a noise `zone`
 * metres wide over `clear`. `columns` a metre of radius, `rings` from the middle out, in radii, closer
 * about the rim, `reach` the radii it needs level and bare, `rim` half the lip's width.
 */
export const ARENA = {
  count: 30,
  tries: 2500,
  max: 4.6,
  rare: 2,
  zone: 34,
  clear: 0.5,
  columns: 16,
  rings: [0, 0.3, 0.55, 0.75, 0.87, 0.94, 1, 1.06, 1.14, 1.28, 1.45],
  reach: 1.5,
  rim: 0.12,
};

// --- rims.ts: the large craters (the user, 2027-01-02: craters that look like the moon's) ---

/** A crater of this radius and more wears a band of detail. */
export const RIM_FROM = 12;
/** Metres of crest a column of the band, about, and metres from a gully to the next. */
export const RIM_STEP = 2;
export const GULLY = 3.2;
/** The wall goes down from the crest to this share of the radius in from it; the floor is inside. */
export const WALL = 0.42;
/** Rows of the band: [metres out from the crest, share of the radius, metres proud of the relief, lean of the normal outward, how much of the crest's tone]. */
export const RIM_ROWS = [
  [0, -WALL, 0.035, 0, 0],
  [0, -0.24, 0.06, -0.08, 0],
  [-1, -0.04, 0.07, -0.27, 0.15],
  [0, 0, 0.09, 0, 1],
  [1.3, 0, 0.06, 0.22, 0.45],
  [3.6, 0, 0.035, 0, 0],
];
/**
 * A crater near 14 m against one of 32 m and more: its columns (metres) and gullies closer, its wall
 * darker, its crest paler and less broken, both leaning more. At the large ones' tones its few metres of
 * wall did not read from a runner's height.
 */
export const RIM_SMALL = {
  from: 32,
  full: 14,
  step: 1.7,
  gully: 2.3,
  wall: -0.16,
  pale: 0.35,
  crest: 0.14,
  lean: 0.6,
};
/** The least and the most a triangle of the band stands over the lattice, metres, before it is cut along its creases (rims.ts drape()). */
export const CLEAR = 0.015;
export const PROUD = 0.25;
/** The most a point of the band is raised to clear the lattice uncut, and how proud it may end, metres (settle()). */
export const SETTLE = 0.05;
export const TOP = 0.22;
/** Tones added to the ground's: the wall, its streaks (either way), the floor, the crest, the blanket thrown out. */
export const RIM_TONE = { wall: -0.24, streak: 0.24, floor: -0.06, crest: 0.44, blanket: 0.16 };
/** How far the blanket goes out from the crest, as a share of the radius. */
export const BLANKET = 0.7;

// --- rift.ts ---

/** The walls' courses: depth and tone. The top is the ground's edge. */
export const COURSES = [
  [0, 1],
  [-4, 0.7],
  [-30, 0.12],
];

// --- pad.ts ---

/**
 * A landing pad: half its plate's side and its disc's radius, the heights of the plate (the brush's,
 * shared/moon.ts) and of the disc on it, the disc's sides and colour; the painted ring's radii; the
 * lamps' count, distance from the middle, half side, glow and colours (one in three the first).
 */
export const PAD = {
  radius: 13,
  deck: 0.25,
  top: 0.27,
  rim: 32,
  dark: [0.13, 0.13, 0.15],
  ring: { radii: [7.6, 8], sides: 28, paint: [0.8, 0.8, 0.82] },
  lamps: {
    count: 24,
    at: 11.6,
    half: 0.25,
    glow: 1.8,
    paint: [
      [1, 0.45, 0.1],
      [1, 0.95, 0.8],
    ],
  },
} as const;

// --- regolith.ts ---

/**
 * The ground's texture (the user, 2027-01-02: squares that repeat; uniform, but without a pattern). `tiles`:
 * the two ways its tile is laid, turned by degrees off every multiple of 45, a side of metres with no
 * simple ratio. `fade`: metres from the eye over which its tone and relief go to the mean, before its
 * period shows. `swell`: the contrast of the slow tones, fine and wide, all that is left past it.
 */
export const REGOLITH = {
  tiles: [
    { turn: 27, side: 2.3 },
    { turn: 64, side: 1.6 },
  ],
  fade: [8, 35],
  swell: [0.3, 0.34],
} as const;

// --- mark.ts ---

/**
 * What is left of the base on the globe once the crater has faded into it (the user, 2027-01-02: a vague
 * shape of it on the orbit's image): how much lighter or darker than the ground its domes, its pads, its
 * rille and rift and the crater's wall are, and how soft (metres). A shape is `least` pixels wide at
 * least, and dims as it stays so while the globe recedes: from high orbit a faint pale speck, its domes `speck` of their tone.
 */
export const MARK = {
  dome: 0.55,
  pad: -0.16,
  line: -0.2,
  wall: 0.22,
  soft: 7,
  least: 2.5,
  speck: 0.6,
} as const;
