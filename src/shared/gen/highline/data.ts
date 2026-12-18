// The tuned numbers of Highline's generated territories (the user, 2026-12-16: the conquest's
// lesser territories play a simplified, random variant of their region's map, like Diablo's).
// Metres unless said. No DOM, no Node API.
import type { WorldDef } from '../../world';
import type { Range } from '../random';
import type { Vec3 } from './types';

/**
 * A half is a grid: two to four columns across x (the routes, as Highline's Spine, Midtown and
 * Lowline), rows of buildings along z from the tower to the plaza on the centre line. Red's half is
 * written, blue's is its mirror image across the line.
 */
export const COLUMNS: Range = [2, 4];
/** The tower's column's width: it holds the spawns, five abreast. */
export const MID_WIDTH: Range = [26, 28];
/** The other columns' width, by the columns drawn (2, 3, 4): the map stays under Highline's 94 m. */
export const SIDE_WIDTH: Range[] = [
  [22, 30],
  [15, 20],
  [10, 12],
];
/** The streets between the columns: from a jump (JUMP_GAP) up to a bridge's length. */
export const STREET: Range = [3.5, 7];
/** Street left outside the first and the last column. */
export const MARGIN = 4;

/** Rows of buildings between the tower and the plaza, a half, by the columns drawn (2, 3, 4): fewer buildings than Highline's. */
export const ROWS: Range[] = [
  [2, 3],
  [2, 3],
  [2, 2],
];
/** A row's depth along z, drawn a row: short blocks beside long ones. */
export const ROW_DEPTH: Range = [10, 18];
/** The gaps between rows: a jump (JUMP_GAP or less) up to a bridge's length. */
export const ROW_GAP: Range = [3, 6.5];
/** The tower's depth: the spawns behind the flag, the racks in front of it. */
export const TOWER_DEPTH = 26;
/** The tower's roof (Highline's is 26). */
export const DECK = 24;

/** The heights a building's roof takes, from a low route's 12 m to a high one's 27 m. */
export const LEVELS = [12, 14.5, 17, 19.5, 22, 24.5, 27];
/**
 * The routes a column takes, one each, shuffled (the first `columns` of the list): a high one, as
 * Highline's Spine, a low one, as its Lowline, and middle ones. Each keeps its roofs in its band
 * of LEVELS (indices, both included) once it has come down from the tower.
 */
export const ROUTES = ['high', 'low', 'mid', 'mid'] as const;
export const BANDS: Record<(typeof ROUTES)[number], Range> = {
  high: [4, 6],
  mid: [2, 4],
  low: [0, 2],
};
/**
 * The steps in LEVELS a column takes from a row to the next one toward the plaza, drawn, then held
 * to its band, and never more than STRIDE levels a row (a stair's climb, MAX_CLIMB).
 */
export const DESCENT = [-1, -1, 0, 0, 1];
export const STRIDE = 2;
/** The levels (indices in LEVELS) of the buildings beside the tower, within a stair of its deck; the tower's column walks from TOWER_LEVEL. */
export const TOWER_SIDE = [3, 4, 5];
export const TOWER_LEVEL = 5;

/**
 * The plaza across the centre line, its shape drawn a map: level with the middle routes, a court
 * sunk among the roofs, a deck raised to the high route, or a steel bridge over the street, short
 * and two columns wide. `half` is its depth on a side of the line, `levels` the heights it takes
 * (the one drawn is among those a stair joins to two roofs of the first row at least).
 */
export const PLAZAS = {
  level: { half: [10, 12], levels: [17, 19.5] },
  court: { half: [10, 13], levels: [12, 14.5] },
  deck: { half: [9, 11], levels: [22, 24.5] },
  bridge: { half: [5, 7], levels: [14.5, 17, 19.5, 22] },
} as const satisfies Record<string, { half: Range; levels: readonly number[] }>;

/**
 * Buildings merged, a half: two rows of a column into a long block, two columns of a row into a
 * wide one across their street, or a long block with an arm across the street (an L). Two roofs
 * merge when they stand within MERGE_DH of each other; the merged roof takes one of their heights.
 */
export const MERGES: Range = [1, 3];
export const MERGE_DH = 2.5;

/**
 * The chance a building of a row (not of the tower's column) is left out, one a half at most, by
 * the rows drawn: always with the most, so that a half keeps fewer buildings than Highline's.
 */
export const VOID = [0.35, 1];
/** The chance a crossing beyond the ones that join every building is built. */
export const EXTRA = 0.45;

/**
 * Climbing jumps (the user, 2026-12-18: more platforms at different heights, the parkour kept):
 * two roofs a jump apart (JUMP_GAP or less) and up to CLIMB_DH apart in height get, CLIMB of the
 * time, a run and a jump onto the higher one's edge, its ledge caught and climbed (GRAB_MAX 2.4 m
 * over the feet, a jump lifting them 1.2 m), instead of a stair; jumped down the other way.
 */
export const CLIMB = 0.6;
export const CLIMB_DH = 2.5;
/** Metres a climb's team strip stands back from the higher roof's edge: the ledge caught stays bare (a body's radius past the climb's inset). */
export const CLIMB_BACK = 1;
/** The widest gap left to a jump, on the level (a sprint jump flies 6.3 m, a run's 4.2 m). */
export const JUMP_GAP = 4;
/** The widest gap a bridge or a stair's landing spans. */
export const MAX_GAP = 8;
/** The most a stair climbs, roof to roof: eleven steps, two levels or the tower's deck over the third. */
export const MAX_CLIMB = 5;
/** A bridge's, a stair's and a jump's lane width. */
export const WAY = 4;
/** The parapets each side of a bridge or a stair over its gap: thick, and high over the top step. */
export const RAIL = 0.3;
export const RAIL_H = 1.1;
/** A step's depth: as Highline's stairs, some 0.9 m a step of at most RISE. */
export const TREAD = 0.9;
/** A bridge's slab, under its top. */
export const SLAB = 0.5;
/** Metres run before a jump, from where its link starts, and the take-off short of the edge. */
export const RUN_UP = 6;
export const TAKE_OFF = 0.4;
/** Metres past the far edge a jump comes down. */
export const LAND = 2.5;
/**
 * The team's accent at a jump's take-off: a strip this deep along the edge. Over 0.6 m, which
 * runner vision would take for a beam and paint red whatever its team (client/render/vision.ts BEAM).
 */
export const STRIP = 0.8;
/** A jump's team strips: how proud of the roof they stand. */
export const TRIM_H = 0.12;
/**
 * The parapets round the roofs (edges.ts), RAIL thick: over a step (STEP_H), so a runner stops
 * against one, and under a vault (VAULT_HIGH), so it never hides a body crouched behind it.
 */
export const PARAPET_H = 1;

/** Cover crates a building's roof gets, their side and their height (a body jumps onto 1.6 m). */
export const CRATES: Range = [1, 3];
export const CRATE_SIDE: Range = [2.5, 3.5];
export const CRATE_H: Range = [1.1, 1.5];
/**
 * Huts a roof gets (a stair head, a plant room), their side and their height: tall enough to hide
 * a body and break the long sights across the roofs, too tall to climb (PULL).
 */
export const HUTS: Range = [1, 2];
export const HUT_SIDE: Range = [4, 7];
export const HUT_H: Range = [3, 4.5];
/**
 * The cover of the middle third, where the fights pile up (place.ts): screens a roof of the row
 * next to the plaza and the plaza's half get, across the map's length so they cut the long sights
 * from camp to camp. Wide, thin and tall enough to hide a standing body, under a pull (PULL 2.8).
 * Those roofs get MID_HUTS more huts too.
 */
export const SCREENS: Range = [1, 2];
export const SCREEN_W: Range = [5, 8];
export const SCREEN_T = 0.8;
export const SCREEN_H: Range = [2, 2.4];
export const MID_HUTS: Range = [1, 1];
/**
 * The terraces on the roofs (tiers.ts; the user, 2026-12-18: more platforms at different heights,
 * the parkour kept): a slab a body jumps onto (TERRACE_H, under HOP 1.6), a deck in one of its
 * corners it pulls itself up onto from the slab (DECK_RISE, under GRAB_MAX 2.4 and PULL 2.8),
 * the deck's top a perch as high as a hut (HUT_H) over the crates. Each roof gets TERRACES of them where they find
 * room off the routes' runs; the plaza's half PLAZA_TERRACES, written with their twins. The deck
 * leaves TERRACE_FLOOR of slab beside it each way: a run-up and room to stand (nav HOP_DEPTH).
 * DECK_CHANCE of the slabs get their deck; the others stay a low ledge.
 */
export const TERRACES: Range = [1, 2];
/** The roofs of the row next to the plaza, where the fights pile up: more of them. */
export const MID_TERRACES: Range = [2, 3];
export const PLAZA_TERRACES: Range = [1, 1];
export const TERRACE_SIDE: Range = [5, 8];
export const TERRACE_H: Range = [1.2, 1.5];
export const DECK_SIDE: Range = [3, 4];
export const DECK_RISE: Range = [2, 2.3];
export const DECK_CHANCE = 0.7;
export const TERRACE_FLOOR = 2.5;
/**
 * Metres a terrace keeps from its roof's edges (the parapet's inside, a body's width and more) and
 * round itself from the others' kept roof (which keeps CLEAR of its own): tighter than a crate's
 * INSET and CLEAR, so that one fits on the rows' shorter roofs.
 */
export const TERRACE_INSET = 1.5;
export const TERRACE_CLEAR = 1;
/**
 * The tall buildings filling the street between two roofs of a row with no crossing (walls.ts):
 * the chance of one, and how far it rises over the higher roof (out of a climb's reach).
 */
export const WALL = 0.75;
export const WALL_RISE: Range = [6, 12];
/**
 * The landmarks a half gets, one kind each, on the roofs (landmarks.ts): a water tower on a
 * plinth, a billboard on a low wall, a glass atrium, a crane on its base. The plinths, walls and
 * bases are perches a body jumps onto (under HOP 1.6), the atrium's roof one it pulls up onto
 * (under PULL 2.8).
 */
export const LANDMARKS: Range = [1, 2];
export const PLINTH = 1.1;
export const TANK: Range = [3, 4];
export const BOARD: Range = [7, 10];
export const ATRIUM: Range = [6, 9];
export const ATRIUM_H = 2.6;
export const MAST: Range = [12, 16];
export const JIB = 10;
/** The plaza's pylons in line with the streets: half their depth, how far they reach past the street each side, their rise. */
export const PYLON_HALF = 3;
export const PYLON_WIDER = 2;
export const PYLON_RISE: Range = [5, 9];
/** A roof this high or higher is on the high route: painted in the palette's `high`, a steel deck (dress.ts). */
export const HIGH = 22;
/** The camp's band in its team's colour round the tower's deck, flat (edges.ts): its width. */
export const TOWER_BAND = 1.2;
/** The camp's banners down the tower's faces: wide, long, and proud of the face. */
export const BANNER_W = 6;
export const BANNER_L = 12;
export const BANNER_T = 0.3;
/** Metres a crate or a pick-up keeps from its roof's edges. */
export const INSET = 2.5;
/** Metres a crate keeps from a crossing's lane and a pick-up, either way. */
export const CLEAR = 1.5;
/** Metres a pick-up keeps round itself for the next one (test/pickups.ts: four pack radii). */
export const SPOT = 2;
/**
 * The routes (routes.ts): a roof entered costs 1, and up to ROUTE_HEIGHT more the farther its height
 * is from the route's (the high one's the tallest, the low one's the lowest); the low one pays
 * ROUTE_REUSE more for each crossing the high one takes, so it goes its own way where it can.
 */
export const ROUTE_HEIGHT = 2;
export const ROUTE_REUSE = 3;
/**
 * Layouts a seed draws, one after the other, until one is joined and dressed (index.ts): six since
 * the climbing jumps (2026-12-18), whose run-ups take more roof than a stair, left four short.
 */
export const ATTEMPTS = 6;
/** Draws a crate or a pick-up gets to find a free place before the seed is given up. */
export const TRIES = 24;

/** A map's colours and light, drawn a seed (palette.ts). */
export interface Palette {
  name: string;
  /** Tints of the buildings' concrete and facades, drawn a building, and of the glass and the steel. */
  facades: Vec3[];
  glass: Vec3;
  steel: Vec3;
  /**
   * The painted façades and roofs, drawn a building (no red or blue: the teams' own), the high
   * route's paint, as Highline's teal Spine, and the parapets' trims.
   */
  paints: Vec3[];
  high: Vec3;
  trim: Vec3;
  sun: WorldDef['sun'];
  sky: WorldDef['sky'];
  fog: NonNullable<WorldDef['fog']>;
}

/**
 * The palettes a generated Highline takes, one a seed (the user, 2026-12-16: each territory its
 * own colours). Hand-tuned so the roofs' edges stand out against the sky and the fog still shows
 * the far tower (exp(-density * 200 m) at 0.4 or more). The sun stays along x, as Highline's: the
 * same light for both teams. The team colours, flags and pick-ups are never tinted.
 */
export const PALETTES: Palette[] = [
  {
    // Highline's own: a clear noon.
    name: 'noon',
    facades: [
      [1, 1, 1],
      [0.92, 0.94, 0.97],
      [0.97, 0.95, 0.9],
    ],
    glass: [1, 1, 1],
    steel: [1, 1, 1],
    paints: [
      [0.86, 0.68, 0.4],
      [0.55, 0.6, 0.4],
      [0.9, 0.86, 0.74],
    ],
    high: [0.12, 0.7, 0.62],
    trim: [0.96, 0.96, 0.93],
    sun: { dir: [0.8, 0.6, 0], color: [2.6, 2.3, 1.8] },
    sky: [
      [0.04, 0.2, 0.72],
      [0.72, 0.86, 0.98],
    ],
    fog: [0.72, 0.86, 0.98, 0.0035],
  },
  {
    name: 'dusk',
    facades: [
      [1, 0.88, 0.76],
      [0.94, 0.8, 0.72],
      [0.98, 0.9, 0.84],
    ],
    glass: [1, 0.78, 0.62],
    steel: [1, 0.9, 0.8],
    paints: [
      [0.86, 0.6, 0.36],
      [0.5, 0.46, 0.4],
      [0.92, 0.8, 0.6],
    ],
    high: [0.14, 0.62, 0.6],
    trim: [1, 0.9, 0.78],
    sun: { dir: [0.9, 0.3, 0], color: [3, 1.8, 1] },
    sky: [
      [0.14, 0.12, 0.36],
      [0.96, 0.58, 0.36],
    ],
    fog: [0.9, 0.58, 0.42, 0.0028],
  },
  {
    name: 'overcast',
    facades: [
      [0.86, 0.88, 0.9],
      [0.78, 0.8, 0.82],
      [0.9, 0.88, 0.85],
    ],
    glass: [0.85, 0.9, 0.95],
    steel: [0.9, 0.9, 0.92],
    paints: [
      [0.74, 0.62, 0.4],
      [0.46, 0.52, 0.42],
      [0.82, 0.8, 0.74],
    ],
    high: [0.1, 0.62, 0.56],
    trim: [0.92, 0.92, 0.9],
    sun: { dir: [0.3, 0.95, 0], color: [1.9, 1.9, 1.95] },
    sky: [
      [0.42, 0.46, 0.52],
      [0.74, 0.76, 0.78],
    ],
    fog: [0.72, 0.74, 0.76, 0.0032],
  },
  {
    // A low sun from +x, as noon's: from -x it lit the faces seen across the map head on, near
    // white (the user, 2026-12-16); darker, warmer façades.
    name: 'dawn',
    facades: [
      [0.76, 0.74, 0.78],
      [0.8, 0.74, 0.72],
      [0.7, 0.72, 0.78],
    ],
    glass: [0.8, 0.9, 1],
    steel: [0.88, 0.92, 1],
    paints: [
      [0.78, 0.6, 0.46],
      [0.5, 0.52, 0.44],
      [0.86, 0.78, 0.68],
    ],
    high: [0.16, 0.6, 0.6],
    trim: [0.92, 0.86, 0.84],
    sun: { dir: [0.88, 0.32, 0], color: [1.5, 1.2, 1.1] },
    sky: [
      [0.1, 0.2, 0.5],
      [0.96, 0.76, 0.7],
    ],
    fog: [0.86, 0.74, 0.72, 0.0028],
  },
  {
    name: 'smog',
    facades: [
      [1, 0.9, 0.74],
      [0.9, 0.82, 0.72],
      [0.96, 0.86, 0.66],
    ],
    glass: [1, 0.82, 0.55],
    steel: [0.95, 0.85, 0.7],
    paints: [
      [0.7, 0.52, 0.3],
      [0.5, 0.48, 0.36],
      [0.84, 0.74, 0.54],
    ],
    high: [0.1, 0.58, 0.54],
    trim: [0.98, 0.9, 0.74],
    sun: { dir: [0.6, 0.8, 0], color: [2.6, 1.9, 1.1] },
    sky: [
      [0.5, 0.4, 0.28],
      [0.9, 0.66, 0.4],
    ],
    fog: [0.86, 0.64, 0.4, 0.0032],
  },
  {
    name: 'night',
    facades: [
      [0.82, 0.88, 1],
      [0.74, 0.8, 0.95],
      [0.9, 0.9, 1],
    ],
    glass: [0.65, 0.85, 1],
    steel: [0.8, 0.88, 1],
    paints: [
      [0.8, 0.66, 0.42],
      [0.5, 0.56, 0.46],
      [0.84, 0.84, 0.8],
    ],
    high: [0.16, 0.76, 0.7],
    trim: [0.86, 0.92, 1],
    sun: { dir: [0.5, 0.86, 0], color: [1.3, 1.5, 2.1] },
    sky: [
      [0.02, 0.04, 0.12],
      [0.14, 0.22, 0.4],
    ],
    fog: [0.12, 0.18, 0.32, 0.0035],
  },
];
