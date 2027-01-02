// The trenches' tuned numbers (trench/, the user, 2026-12-22: "a network of connecting trenches behind
// the bunkers"; modern, not WWII: no sandbag). Metres; colours are linear RGB.
import { TEX } from '../../../shared/types';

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
  /** How far under the ground it ends, all round (mouths.test.ts). */
  under: 0.26,
  /** Fresh from the ground, dug a while ago, dried on the crests and the edges. */
  fresh: [0.17, 0.11, 0.063],
  dug: [0.27, 0.185, 0.11],
  dry: [0.47, 0.365, 0.245],
  /** Metres over the ground round it at which it is all earth: none where it comes up through that. */
  meets: 0.3,
};
/**
 * The mud down the floors (mud.ts, the user, 2027-01-01: "with mud at the bottom"): `tread` m over the sand, its
 * heaps `lump` m high over `size` m and `clod` over `grit` m, `least` m at its lowest, where it is wettest. Up a ramp it runs out
 * into the sand round where the floor is `out` m deep, give or take `ragged`.
 */
export const MUD = {
  tread: 0.035,
  lump: 0.17,
  size: 1.5,
  clod: 0.11,
  grit: 0.7,
  least: 0.008,
  out: 0.45,
  ragged: 0.5,
  /** Soaked, in the hollows; stiffer, on the heaps and down the middle. */
  wet: [0.088, 0.064, 0.044],
  stiff: [0.18, 0.137, 0.098],
  /** The puddles: one tried every `each` m, `r` m across its half, `high` m over the mud's bottom; at `deep` of its half the water is at its darkest. */
  pool: { each: 1.55, r: [0.45, 1.15], high: 0.014, deep: 0.66, rgb: [0.03, 0.026, 0.022] },
  /** The boots' prints, either side of the duckboards: a stride, how far off the middle, half a sole's length and width. */
  print: { stride: 0.72, off: [0.75, 1.15], sole: [0.15, 0.052], rgb: [0.07, 0.05, 0.034] },
  /** Thrown up the foot of the walls: how high and how far out, a point every `each` m. */
  splash: { high: [0.1, 0.34], out: [0.2, 0.5], each: 0.5 },
};
/**
 * What the mud wears (the user, 2027-01-02: "improve the ground textures of the trenches, the mud"): a layer of the
 * landing's textures nothing else here draws (soil-texture.ts), laid twice every `tile` m, turned, one or the other by a third
 * laying every `broad` m, which also lifts and sinks it; `gain` brings its mean to 1; its relief `high` m, strong enough
 * for a ridge, a clod or a sole to be lit on one side and dark on the other (the user, 2027-01-02: "use bump mapping?"). `soaked`: the
 * tones (linear red) between which the mud goes from soaked to stiff; `pool`: from a puddle to its shore.
 */
export const MUD_TEX = {
  layer: TEX.LAVA,
  tile: 1.5,
  broad: 6.1,
  gain: 3.3,
  high: 0.16,
  soaked: [0.08, 0.175],
  pool: [0.035, 0.06],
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
export const CLODS = { each: 1.3, empty: 0.45, r: [0.07, 0.2], far: 0.085 };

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
  /** Up a ramp its lengths, short for it to come down by steps; a length lower than `plain` at an end is earth alone. */
  ramp: 0.75,
  plain: 0.34,
  /** There the earth behind them follows the bank's edge every `step` m, `over` m over it. */
  backing: { step: 0.2, over: 0.05 },
  /** Metres dug at which the floor is nearly down and the bank level: no need of it from there. */
  whole: 1.6,
  /** Boards: their pitch up the wall, gap, thickness, length; the posts' half width and how far over the bank. */
  board: { pitch: 0.29, gap: 0.025, thick: 0.035, long: 2.2 },
  post: { half: 0.055, over: [0.06, 0.24], each: 1.5 },
  /** Corrugated sheets: their width, the ribs' pitch and half depth. */
  sheet: { wide: 1.05, rib: 0.15, deep: 0.024 },
  /** Geotextile behind mesh, held by pickets `each` m apart, bellying out `belly` m between them, in folds of `sag`. */
  cloth: { each: 1.15, belly: 0.085, sag: 0.02 },
  /** The bank behind a wall as it casts: `wide` m of it, `under` m lower than it is. */
  lid: { wide: 1.6, under: 0.1 },
  /** How far out and over the lip a revetment turned away from the sun casts from. */
  proud: [0.03, 0.04],
  /** The rough walls' light, for the gaps, folds and posts they go without; their cloth's and sheets' too. */
  rough: { wood: 0.62, rest: 0.7 },
};
/** The revetments' own layers of the landing's textures, which nothing else here draws (panel-texture.ts): the cloth, the cloth at a wall's foot, the sheets; the cloth's tile is `tile` m wide. */
export const WEAR = { cloth: TEX.WALL, foot: TEX.HIDE, sheet: TEX.HULL, tile: 1.25 };
/** A picket's paint and the mesh over the cloth. */
export const SHEET = {
  picket: [0.1, 0.13, 0.08],
  mesh: [0.26, 0.27, 0.26],
};
/** The timbers' light on TEX.WOOD: the boards', the posts', the fire steps', and how much one differs from the next. */
export const TIMBER = { board: 0.7, post: 0.55, step: 0.72, wander: 0.35 };

/**
 * The duckboards down the floors (boards.ts): panels `long` m long, `half` m to a side, a slat `slat` m
 * wide every `pitch` m, `high` m over the earth, a share `lost` of them missing; one panel to the next askew by `yaw` at most.
 */
export const DUCK = {
  long: 1.9,
  gap: 0.1,
  half: 0.56,
  slat: 0.12,
  pitch: 0.19,
  /** Half sunk in the mud (the user, 2027-01-01), a corner deeper than the next by `sink` at most; none on a floor less than `deep` m down. */
  high: 0.07,
  sink: 0.08,
  deep: 1.1,
  lost: 0.08,
  yaw: 0.05,
  rgb: [0.24, 0.175, 0.11],
  mud: [0.105, 0.07, 0.04],
  /** From far off: the slats' tone with the earth's between them. */
  far: [0.2, 0.144, 0.09],
};
