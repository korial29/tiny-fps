// The tuned numbers of the open tactics maps, every setting's (the user, 2026-12-22: "favour
// accessibility and large spaces to move in rather than parkour"; the same day, for every map:
// "one storey at most, prefer flat maps, which read better, with some relief and nothing more",
// no jumps, few stairs, bridges welcome). Metres unless said. No DOM, no Node API.
import type { Range } from '../random';

/** Half the width and half the length of a map, drawn. */
export const HALF_W: Range = [68, 76];
export const HALF_L: Range = [107, 114];
/** The flag's place in from the map's end: the racks and the spawns stand behind it. */
export const BASE_IN = 22;
/** The one raised level over the ground: the height the high-ground bonus asks for (bot/height HIGH_GROUND). */
export const RAISE = 3;
/**
 * A ramp's length up to it (1 in 5) and its micro-steps: STEP high on treads of TREAD, under the
 * walk's STEP_H 0.5, drawn as one slope through the treads' middles.
 */
export const RAMP_L = 15;
export const [STEP, TREAD] = [0.15, 0.75];
/** The parapets: thick, and high over the floor behind them. */
export const [WALL_T, WALL_H] = [0.5, 1];
/** The parapets' foot under the floor, hidden in the slab. */
export const FOOT = 0.4;

/** The gardens laid on what is left of the ground, walked on: how many a side, their sides, the tries. */
export const GARDENS: Range = [4, 6];
export const GARDEN: Range = [9, 20];
export const GARDEN_TRIES = 120;

/** Metres kept clear round the flag: to each side, toward the enemy (the dropship and its squad), behind. */
export const [BASE_SIDE, BASE_FRONT, BASE_BACK] = [15, 30, 19];
/**
 * The motor pools (the user, 2026-12-22: jeeps and planes come to the mode later): on each side of
 * the flag a spot for a jeep and a pad for a plane, their middles across and behind the flag, the
 * metres kept clear round each (the ship is 13 m by 13, shared/ship/; the rover 4.4 m by 2.1), and
 * how far out from the flag the floor must run for them.
 */
export const [PLANE_X, PLANE_Z, PLANE_R] = [25, 6, 7.5];
export const [CAR_X, CAR_Z, CAR_R] = [21, -7, 3.5];
export const POOL_OUT = 34;
/** The highest a map's own solid stands over its ground: a plane crosses at 20 to 25 m (the user, 2026-12-22). */
export const CEILING = 15;

/** Metres kept clear round a flank's building for its forward drops: before it and to each side. */
export const [FLANK_FRONT, FLANK_SIDE] = [17, 9];

/**
 * The clumps of cover: metres from one to the next and to any wall (at least 5 asked, 6 so that no
 * passage is narrower than PASSAGE), how many a map aims at, the tries, and the share of
 * them in the middle third.
 */
export const CLUMP_GAP = 6;
export const CLUMPS: Range = [44, 56];
export const CLUMP_TRIES = 1500;
export const MIDDLE_SHARE = 0.6;

/** Round a flag, for red (its back toward +z): the spawns' rows (z), their places across, the racks' row and places. */
export const SPAWN_ROWS = [9.5, 13];
export const SPAWN_X = [-12.25, -8.75, -5.25, -1.75, 1.75, 5.25, 8.75, 12.25];
export const RACK_Z = 5;
export const RACK_X = { rack: -3, blade: 3, rail: -7, rifle: 7, flak: -11, rocket: 11 } as const;

/** Pick-ups a side, metres between any two, and the clear floor round one. */
export const [PACKS, AMMO, CELLS, VESTS] = [5, 4, 1, 1];
export const [ITEM_GAP, ITEM_CLEAR] = [14, 2];

/** The wall in the team's colour behind its spawns: half its width, its height, thick. */
export const [BANNER, BANNER_H, BANNER_T] = [13, 3.2, 0.6];

// ---- What the validator asks (check.ts).

/** Floor walked to from red's flag, of the map's whole rectangle. */
export const WALKABLE = 0.75;
/** Lanes from base to base, and the metres each is wide at its narrowest. */
export const [LANES, LANE_W] = [3, 12];
/** The narrowest way between any two obstacles, clumps counted. */
export const PASSAGE = 6;
/** The nav's way over the straight line, between bases, points and landing zones. */
export const DETOUR = 1.25;
/** The raised share of the walkable floor at most (a minority). */
export const RAISED = 0.3;
/** Metres between the bases. */
export const APART: Range = [170, 200];
/** The share of the lines along the map that see farther than SIGHT, from eyes HEAD high. */
export const HEAD = 1.6;
export const [SIGHT, OPEN_LINES] = [130, 0.45];

/** Seeds tried from one asked, and maps kept. */
export const [SEEDS, KEPT] = [16, 8];

/** Metres a ramp's side may stand over the floor beside it with no parapet: its first cell only. */
export const RAMP_SIDE = 0.15;
