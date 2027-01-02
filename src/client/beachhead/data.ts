// The landing's scenery's tuned numbers (docs/ASSAULT.md, the user, 2026-12-19: no cubes or boxes on
// this map, every piece round or bevelled). Colours are linear RGB.
import { CREST_LAMP } from '../landfall/data';

/**
 * The beach's steel (the user, 2026-12-21: modern, not WWII's rust): galvanised grey, each beam's
 * shade wandering either way, its ends `tip` m painted hazard yellow.
 */
export const RUST = [0.36, 0.37, 0.38];
export const RUST_WANDER = 0.18;
export const HAZARD = { rgb: [0.62, 0.45, 0.04], tip: 0.3 };
/** A steel frame's beams: their half width across and their sides round (rounded square tubes). */
export const BEAM = { half: 0.11, sides: 8, e: 0.45 };
/**
 * A steel wedge barrier in place of each hedgehog (hedgehog.ts, the user, 2026-12-21: "oui en
 * acier", a modern steel obstacle, no Czech hedgehog's cross): two side frames `wide` m apart, each
 * a right triangle in profile, its foot from `front` (seaward, m from the middle) to `back`, its
 * upright at `back` HEDGEHOG.high tall; cross beams at the upright's top and foot, the front foot
 * and `mid` up the slope; a skid under each foot `skid` m past it; the top beam striped hazard
 * yellow in `stripes` bands; a welded node `node` m round at each corner; a deflector plate over
 * the slope, `plate` m half thick; its yaw at most `turn` off facing the sea.
 */
export const WEDGE = {
  wide: 1.0,
  front: -1.0,
  back: 0.45,
  mid: 0.5,
  skid: 0.18,
  stripes: 5,
  node: 0.15,
  plate: 0.035,
  turn: 0.25,
};

/**
 * The beach's precast concrete barriers (barrier.ts jersey(), the user, 2026-12-21: modern cover
 * in place of the sandbags): a segment about `long` m, `gap` m between two, its ends chamfered
 * `chamfer` m, its light wandering `wander` either way. Its profile from the right toe to the
 * crown, across (m) and up (a share of its height; under 0, metres sunk into the sand): the plumb
 * toe, the steep lower face, the near-plumb upper one, the rounded crown. Its cap, dark armoured
 * steel along the crown: half width, half height, how far over the crown, its sides and
 * squareness, and how far short of the ends. Thicker from the lower face up since 2026-12-22, as the
 * barriers went from 0.9 to 1.4 m high: no thin blade, and nearer the boxes that stop a bolt.
 */
export const BARRIER = {
  long: 1.3,
  gap: 0.06,
  chamfer: 0.05,
  wander: 0.16,
  profile: [
    [0.28, -0.25],
    [0.28, 0.08],
    [0.26, 0.13],
    [0.21, 0.3],
    [0.155, 0.93],
    [0.135, 0.98],
    [0.09, 1],
  ] as [number, number][],
  cap: { half: 0.12, high: 0.035, lift: 0.01, sides: 8, e: 0.4, inset: 0.12 },
  steel: [0.16, 0.17, 0.17],
};

/**
 * The gabion cells on the trench's rims and round the command post (barrier.ts gabion()): about
 * `long` m along, `half` m either side of the line, a superellipse in plan (`sides`, `e`), bulging
 * `bulge` at mid height; the geotextile's colour and its wander, the earth on top, the posts'
 * steel and their half width.
 */
export const GABION = {
  long: 1,
  half: 0.27,
  sides: 12,
  e: 0.3,
  bulge: 0.04,
  /** Of the trenches' woven cloth (trench/panel-texture.ts). */
  light: 0.92,
  wander: 0.14,
  earth: [0.24, 0.19, 0.12],
  steel: [0.33, 0.34, 0.33],
  post: 0.03,
};

/**
 * The concrete's light: the seawall's, the casemates' and the tower's, darker where the sea wets
 * the seawall (up to `wet` m over the sand), and a little darker at a wall's foot.
 */
export const CONCRETE = {
  seawall: 0.4,
  casemate: 0.36,
  barrier: 0.46,
  tower: 0.4,
  wet: 0.9,
  /** Metres a repeat of the texture, its panels (the main session, 2026-12-19: the 1 m grid read as tiles). */
  panel: 2.5,
  wallPanel: 3,
};

/** The ring of points round a swept section: how many, and its squareness (sweep.ts section()'s exponent). */
export const SECTION = { n: 16, e: 0.35 };

/**
 * The seawall's wave-return profile across it, from the sea's side to the land's: x from the line
 * (SEAWALL.x), y over the sand at its foot. The face curls out toward the sea at the top, a rounded
 * lip, a level top, a bevel, the back plumb.
 */
export const PROFILE: [number, number][] = [
  [-0.62, -0.6],
  [-0.62, 0.5],
  [-0.65, 1.05],
  [-0.73, 1.55],
  [-0.88, 2.0],
  [-1.06, 2.36],
  [-1.22, 2.6],
  [-1.2, 2.75],
  [-1.04, 2.82],
  [0.48, 2.82],
  [0.6, 2.72],
  [0.6, -0.6],
];
/** Metres along the seawall between two of its rings, and the rings round a run's rounded end. */
export const WALL_RING = 0.8;
export const WALL_END = 8;

/**
 * The sand over a casemate's roof, the dune's own blown back over it (the user, 2026-12-21: the hill
 * a dune; it was the hill's grass).
 */
export const SOD = [0.52, 0.48, 0.38];

/** The flag on the command post's mast: its cloth, its size, its rows and columns. */
export const FLAG = { rgb: [0.24, 0.27, 0.16], long: 1.6, high: 1, cols: 8, rows: 4 };
/** The mast's and the dish's steel. */
export const STEEL = [0.42, 0.43, 0.45];
/** A slit's dark (a casemate's, the tower's). */
export const DARK = [0.03, 0.03, 0.035];

/**
 * A fern's stand-in seen from the barges (bush.ts, Decor.grassDistant, past GRASS_FAR; the user,
 * 2026-12-22: the first, dark blocks read as hard pastilles, "adoucir"): a soft low dome, one fern
 * in `keep` drawn, `wide` m across (times a banana plant's 1.25) and `tall` m high (each a range),
 * its rim shaken by `wobble` of its radius round `sides` points, its foot `sink` m into the sand in
 * the sand's own colour so it blends there; its greens `top` and `mid`, near the ferns' own.
 */
export const FERN_STAND = {
  keep: 0.6,
  wide: [2.4, 3.2],
  tall: [0.7, 1.05],
  wobble: 0.22,
  sides: 6,
  sink: 0.12,
  top: [0.19, 0.4, 0.08],
  mid: [0.13, 0.31, 0.06],
};

/**
 * A tuft of marram on the dune (marram.ts; the main session, 2026-12-22: tufts of fern fronds read
 * as ferns, real thin blades instead): `blades` from one root `root` m across, each rising at an
 * elevation `rise` (radians, and its spread) that arches over by `arch` toward its tip, `long` m
 * (and its spread), `wide` m at its foot to a point, in `steps`; one blade in `dry` is straw. Its
 * greens: `rgb` at the foot, `tip` toward the tip, `straw` a dry blade's. Its far shape (to
 * GRASS_FAR): `fan` broad spikes round the root, `fanWide` m at their foot.
 */
export const MARRAM_TUFT = {
  blades: 13,
  root: 0.14,
  rise: [1.38, 0.22],
  arch: 0.55,
  long: [0.7, 0.45],
  wide: 0.04,
  steps: 3,
  dry: 0.22,
  rgb: [0.3, 0.38, 0.16],
  tip: [0.55, 0.58, 0.3],
  straw: [0.66, 0.6, 0.38],
  fan: 4,
  fanWide: 0.16,
};

/**
 * The defenders' banner on each bunker's sea front (banners.ts; the user, 2026-12-23: "la bannière sur
 * la façade des 2 bunkers au milieu de leur façade", "la bannière des défenseurs"), metres. On the
 * rock's face right under the slit: the concrete there shows 0.4 m over the rock's lip, and the band
 * over the slit is 1.35 m high, a banner 1 m wide that nobody reads from the beach. `x` the cloth's
 * front from the bunker's middle, 0.1 m clear of the drawn rock; `top` over its floor, the rod under
 * the lip (-1) and out of the gunner's sight; `height`: the emblem's foot shows over the ledge under
 * it from the seawall; `reach` back into the rock for the brackets; `layer` between its parts and `behind`
 * to its back, seen from 125 m (2 mm dashed its gilt edge); `lamp`: Landfall's daylight (landfall/data.ts CREST_LAMP).
 */
export const BUNKER_BANNER = {
  x: -5.45,
  top: -1.6,
  width: 4.4,
  height: 6.05,
  reach: 0.55,
  layer: 0.03,
  behind: 0.05,
  lamp: CREST_LAMP,
};
