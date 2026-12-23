// The trenches' tuned numbers (trench/, the user, 2026-12-22: "a network of connecting trenches behind
// the bunkers"; modern, not WWII: no sandbag). Metres; colours are linear RGB.

/**
 * The turned earth over the banks' boxes (spoil.ts), on a lattice `cell` m wide: a box's share of the ground
 * within `blur` m makes the bank's height there, so no box's step shows; its lumps are `lump` m high over
 * `size` m and `clod` over `grit` m, its outer edge ragged by `ragged`, its lip by the wall `lip` m lower.
 */
export const SPOIL = {
  cell: 0.5,
  blur: 0.75,
  lump: 0.3,
  size: 1.7,
  clod: 0.14,
  grit: 0.6,
  ragged: 0.95,
  lip: 0.05,
  /** Fresh from the ground, dug a while ago, dried on the crests and the edges. */
  fresh: [0.17, 0.11, 0.063],
  dug: [0.27, 0.185, 0.11],
  dry: [0.47, 0.365, 0.245],
  /** The floors' trodden earth, `tread` m over the sand: damp mud, and dried. */
  tread: 0.025,
  mud: [0.34, 0.255, 0.17],
  trod: [0.68, 0.58, 0.45],
};
/**
 * How the trenches are drawn by distance (render/detail/steps.ts, 2026-12-23), by tiles of `tile` m: the fine pieces
 * within `reach` m of the eye, stand-ins past it to `end`, rough shapes further still, which cast for all three (both distances
 * shorter in the pixel mode, whose pixels are larger: Session.reach). A stand-in has no face narrower than `face` m, no
 * straight piece shorter than `long`, no rope shorter than `rope`, no curve nearer than `bend` to its chord; a rough
 * shape nothing under `thick` m across: the sun's map has a texel of 0.09 m.
 */
export const LEVEL = {
  tile: 5,
  reach: 20,
  end: 55,
  face: 0.045,
  long: 0.1,
  rope: 0.7,
  bend: 0.012,
  thick: 0.05,
};

/** The clods and stones lying on the banks: one tried every `each` m each way, `empty` left out, `r` m across; past LEVEL.reach only those over `far`. */
export const CLODS = { each: 1.1, empty: 0.45, r: [0.07, 0.2], far: 0.085 };

/** The bare earth behind a revetment, seen in its gaps. */
export const SOIL = [0.15, 0.1, 0.06];
/**
 * The revetments along the walls (revet.ts). The outline is `back` m behind the boxes' faces, so what stands
 * on it comes out to them; a stretch keeps one kind over about `patch` m; under `low` m high it is boards
 * whatever its kind, under `least` m nothing.
 */
export const REVET = {
  back: 0.07,
  patch: 9,
  low: 0.9,
  least: 0.2,
  /** Boards: their pitch up the wall, gap, thickness, length; the posts' half width and how far over the bank. */
  board: { pitch: 0.235, gap: 0.025, thick: 0.035, long: 2.2 },
  post: { half: 0.055, over: [0.06, 0.24], each: 1.5 },
  /** Corrugated sheets: their width, the ribs' pitch and half depth. */
  sheet: { wide: 1.05, rib: 0.15, deep: 0.024 },
  /** Geotextile behind mesh, held by pickets `each` m apart, bellying out `belly` m between them. */
  cloth: { each: 1.15, belly: 0.085 },
  /** The bank behind a wall as it casts: `wide` m of it, `under` m lower than it is. */
  lid: { wide: 1.6, under: 0.1 },
  /** How far out and over the lip a revetment turned away from the sun casts from. */
  proud: [0.03, 0.04],
  /** The rough walls' light, for the gaps, folds and posts they go without; how rusty the sheets are there. */
  rough: { wood: 0.62, rest: 0.8, rust: 0.35 },
};
/** Galvanised steel, its rust, a picket's paint, the geotextile and the mesh over it. */
export const SHEET = {
  zinc: [0.33, 0.35, 0.35],
  rust: [0.27, 0.13, 0.06],
  picket: [0.1, 0.13, 0.08],
  cloth: [0.47, 0.39, 0.25],
  mesh: [0.26, 0.27, 0.26],
};
/** The timbers' light on TEX.WOOD: the boards', the posts', the fire steps', and how much one differs from the next. */
export const TIMBER = { board: 0.7, post: 0.55, step: 0.72, wander: 0.35 };

/**
 * The duckboards down the floors (boards.ts): panels `long` m long, `half` m to a side, a slat `slat` m
 * wide every `pitch` m, `high` m over the earth, a slat in 1 / `lost` missing; one panel to the next askew by `yaw` at most.
 */
export const DUCK = {
  long: 1.9,
  gap: 0.1,
  half: 0.46,
  slat: 0.12,
  pitch: 0.19,
  high: 0.075,
  lost: 0.05,
  yaw: 0.03,
  rgb: [0.4, 0.3, 0.19],
  mud: [0.24, 0.17, 0.1],
  /** From far off: the slats' tone with the earth's between them. */
  far: [0.4, 0.31, 0.205],
};
