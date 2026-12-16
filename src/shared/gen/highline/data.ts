// The tuned numbers of Highline's generated territories (the user, 2026-12-16: the conquest's
// lesser territories play a simplified, random variant of their region's map, like Diablo's).
// Metres unless said. No DOM, no Node API.
import type { Range } from '../random';

/**
 * A half is a grid: three columns across x (the three routes, as Highline's Spine, Midtown and
 * Lowline), rows of buildings along z from the tower to the plaza on the centre line. Red's half is
 * written, blue's is its mirror image across the line.
 */
export const COLUMNS = 3;
/** The middle column's width: the tower stands on it and holds the spawns, five abreast. */
export const MID_WIDTH: Range = [26, 30];
/** The side columns' width. */
export const SIDE_WIDTH: Range = [15, 20];
/** The streets between the columns: from a jump (JUMP_GAP) up to a bridge's length. */
export const STREET: Range = [3.5, 7];
/** Street left outside the first and the last column. */
export const MARGIN = 4;

/** Rows of buildings between the tower and the plaza, a half. */
export const ROWS: Range = [2, 3];
/** A row's depth along z. */
export const ROW_DEPTH: Range = [14, 18];
/** The gaps between rows: a jump (JUMP_GAP or less) up to a bridge's length. */
export const ROW_GAP: Range = [3, 6.5];
/** The tower's depth: the spawns behind the flag, the racks in front of it. */
export const TOWER_DEPTH = 26;
/** The tower's roof, the highest of a half (Highline's is 26). */
export const DECK = 24;
/** Half the plaza's depth: it stands across the centre line, written once. */
export const PLAZA_HALF: Range = [10, 12];

/** The heights a building's roof takes, Highline's Lowline's (14.5) up to its terraces'. */
export const LEVELS = [14.5, 17, 19.5, 22];
/** The plaza's heights: the one drawn is among those a stair joins to two roofs of the first row at least. */
export const PLAZA_LEVELS = [14.5, 17, 19.5];
/**
 * The steps in LEVELS a column takes from a row to the next one toward the plaza, drawn: mostly
 * down, so that a half climbs to its tower, and never more than a stair's climb (MAX_CLIMB).
 */
export const DESCENT = [-1, -1, 0, 0, 1];
/** The levels (indices in LEVELS) of the buildings beside the tower: within a stair of its deck. */
export const TOWER_SIDE = [2, 3];

/**
 * The chance a side building of a row (not the tower's) is left out, one a half at most, by the
 * rows drawn: always with the most, so that a half keeps fewer buildings than Highline's.
 */
export const VOID = [0.35, 1];
/** The chance a crossing beyond the ones that join every building is built. */
export const EXTRA = 0.45;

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
/** The team's accent at a jump's take-off: a strip this deep along the edge. */
export const STRIP = 0.6;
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
 * The tall buildings filling the street between two roofs of a row with no crossing (walls.ts):
 * the chance of one, and how far it rises over the higher roof (out of a climb's reach).
 */
export const WALL = 0.75;
export const WALL_RISE: Range = [6, 12];
/** The plaza's pylons in line with the streets: half their depth, how far they reach past the street each side, their rise. */
export const PYLON_HALF = 3;
export const PYLON_WIDER = 2;
export const PYLON_RISE: Range = [5, 9];
/** Metres a crate or a pick-up keeps from its roof's edges. */
export const INSET = 2.5;
/** Metres a crate keeps from a crossing's lane and a pick-up, either way. */
export const CLEAR = 1.5;
/** Metres a pick-up keeps round itself for the next one (test/pickups.ts: four pack radii). */
export const SPOT = 2;
/** Metres either side of the middle column's middle the plaza's armour and rail cell stand. */
export const LINE_SPREAD = 6;
/** Draws a crate or a pick-up gets to find a free place before the seed is given up. */
export const TRIES = 24;
