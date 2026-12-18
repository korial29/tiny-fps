// The numbers of a generated Landfall's forest seed (the user, 2026-12-17: on some seeds the play
// goes inland, into clearings joined by wide paths among the trees, round a plaza with a stepped
// pyramid in ruins): close fights among trunks and stones against the open beach's long ones. Red's
// half, x and z as the map's; blue's is the mirror, the plaza and the pyramid across the line.
// No DOM, no Node API.
import type { Range } from '../../random';

/**
 * The share of seeds that go inland (the user, 2026-12-17: about one in three); one whose layout
 * fits on none of its sands stays a beach. Two in three since the user's 2026-12-18 request (open
 * the forest, the flags in it, the game played there): most seeds play among the trees, a third
 * keep the open beach and its `plain:` look for the change of scene.
 */
export const FOREST_CHANCE = 2 / 3;
/** Layouts tried before a seed gives up its forest and stays a beach (24 since the home clearing and the broader clearings, 2026-12-18: 12 left 52 seeds in 100 inland of the 67 drawn so). */
export const LAYOUTS = 24;

/** A path's width: wide, two runners abreast with room to dodge (8 to 10 since 2026-12-18, the user: open the forest; 6 to 8 before). */
export const PATH_W: Range = [8, 10];
/** Where a path leaves the sand, x: before the first palms, which stand at 90. */
export const MOUTH_X = 86;
/** The route's point on the sand before a path's mouth, x. */
export const SHORE_X = 83;

/** The plaza round the pyramid: its west edge, its east edge, its half width along z. */
// Deep enough in that the trees between it and the sand hide the flags from the pyramid's top.
// Its west edge 116 to 120 since 2026-12-18 (118 to 122 before), its half width 24 to 28 (22 to
// 28): the first clearing's link down to it has room along x.
export const PLAZA = { x0: [116, 120] as Range, x1: 148, half: [24, 28] as Range };
/** The first clearing off the plaza, red's: its west edge, its width, the gap from the plaza, its depth along z. */
// Broader since 2026-12-18 (the user: open the forest, play in it): 20 to 24 by 14 to 18 m (14 to
// 20 by 12 to 16 before), the second 16 to 20 by 14 to 18 (12 to 16 by 12 to 16).
export const CLEAR_A = {
  x0: [106, 110] as Range,
  w: [20, 24] as Range,
  gap: [6, 9] as Range,
  h: [14, 18] as Range,
};
/** The second, deeper in: its west edge, width, its z from the first's, its depth. */
export const CLEAR_B = {
  x0: [136, 142] as Range,
  w: [16, 20] as Range,
  dz: [-2, 4] as Range,
  h: [14, 18] as Range,
};
/** No clearing past this z (the camp's forest stays whole). */
export const LAST_Z = 202;

/**
 * The home clearing, red's (the user, 2026-12-18: recentre the flags so that the game is played in
 * the forest): the flag and the spawns leave the camp on the sand for a clearing in the trees past
 * the first one, joined to it by a link and to the sand by a path of its own. Its west edge, width,
 * its gap past the first clearing, its depth along z, the last z it reaches.
 */
export const HOME = {
  x0: [98, 102] as Range,
  w: [20, 24] as Range,
  gap: [5, 8] as Range,
  h: [18, 20] as Range,
  last: 210,
};
/**
 * The home's floor brought level round its flag (beach/ground.ts level(): flat for 6 m round the
 * square, back to the forest floor 6 m further), as the camp's sand is: the base's painted square
 * (render/vision.ts zones(), 4.2 m half side) lies on it. The square's half side: 7 m, so that every
 * lattice cell under a spawn or a rack has its four nodes on the level floor (its height exact, its
 * mirror twin's to the float).
 */
export const HOME_FLAT = 7;
/**
 * The spawns behind the flag, away from the centre line: two rows `rows` m past it, x offsets `xs`
 * (the second row's moved on by `shift`); the racks either side of it, `racks` m off it along x:
 * the gun rack (east) and the katana rack (west) level with it, the flak and rocket racks a cell
 * nearer the centre line. All on the level floor.
 */
export const HOME_SPAWNS = { rows: [4, 8], xs: [-6, -2, 2, 6], shift: 1, racks: 7 };
/** What of the home stays clear of ruins and terraces round its flag: half its width, how far toward the centre line and away from it. */
export const HOME_CORE = [9, 6, 9.5];

/**
 * The terraces (the user, 2026-12-18: more platforms at different heights, the parkour kept):
 * stepped platforms of the temple's stone in the plaza and the clearings, three tiers, each a
 * vault over the last (a top 0.5 to 1.2 m over the feet is vaulted onto, VAULT_HIGH), the last on
 * some a jump and a ledge grab (GRAB_MIN to GRAB_MAX over the feet). Red's: how many, the first
 * top over the highest ground under it, each next tier's rise, the chance and the rise of a ledge
 * as the last, each tier's depth along the climb, the first tier's width across it and how much
 * narrower each next one is, the run-up on the ground before it, where a leap onto a ledge goes
 * off (m before its face), the most its first face may rise over the ground at its foot (a vault,
 * VAULT_HIGH 1.2), and the least each tier stands over the highest ground under it.
 */
export const TERRACES: Range = [2, 4];
export const TERRACE = {
  first: [0.8, 0.95] as Range,
  rise: [0.9, 1.05] as Range,
  // A ledge 2.1 to 2.3 m over the tier below: the hanging body (HANG_H 2 m under the top) clears it.
  ledge: { chance: 0.4, rise: [2.1, 2.3] as Range },
  deep: [2.8, 3.5] as Range,
  wide: [5, 7] as Range,
  narrow: 0.8,
  run: 4,
  off: 1.1,
  slope: 1.15,
  clear: 0.5,
};

/**
 * The pyramid on the centre line (the user, 2026-12-17: a Maya temple in ruins, generic, built of
 * blocks): its middle's x, its base's half side, its tiers and each one's height and inset, the stair
 * up its west face (each step's rise and run: under STEP_H, 0.5 m, a runner walks it), the shrine
 * on its top (half side, wall, height, roof).
 */
// Deep in the plaza, short of the bunker's hole (x 148): the forest's tall crowns between its top
// and the sand (crowns stand 10 m past x 115) hide the flags from it.
export const PYRAMID = {
  // Massive (the user, 2026-12-17): on a broad plinth; its east edge short of the bunker's hole.
  x: [136, 139] as Range,
  half: [6, 7.5] as Range,
  // Three tiers at most: the shrine's roof, the high point, stays under the forest's crowns.
  tiers: [2, 3] as Range,
  tier: 1.5,
  inset: 1.2,
  stair: { half: 2, rise: 0.42, run: 0.4 },
  // A plinth round its foot, `out` broader, `h` over the highest ground under it, cut for the stair.
  plinth: { out: 1.5, h: 0.6 },
  shrine: { half: 1.8, wall: 0.4, h: 2.2, roof: 0.35, door: 0.9 },
};
/** How a pyramid is broken: its back's upper tiers fallen, its sides' corners, or none. */
export const BREAKS = ['back', 'corners', 'none'] as const;
/** What a broken part drops: the height lost. */
export const FALLEN = 1.5;

/** The ruins strewn in the plaza and the clearings, red's: how many, and their kinds' sizes (width, length, height). */
export const RUINS: Range = [16, 24];
export const RUIN_KINDS = [
  // A wall broken off: cover a runner's height or a ledge to climb.
  { kind: 'wall', w: [0.9, 0.9] as Range, l: [3, 6] as Range, h: [1.2, 2.6] as Range, weight: 4 },
  // A block fallen from the temple.
  {
    kind: 'block',
    w: [1.1, 1.7] as Range,
    l: [1.1, 1.7] as Range,
    h: [0.9, 1.6] as Range,
    weight: 3,
  },
  // A stela, or a column standing.
  {
    kind: 'stela',
    w: [0.8, 0.9] as Range,
    l: [0.8, 0.9] as Range,
    h: [2.4, 3.4] as Range,
    weight: 2,
  },
  // A low platform, a step up.
  { kind: 'platform', w: [4, 6] as Range, l: [4, 6] as Range, h: [0.7, 1.1] as Range, weight: 1 },
] as const;
/** Room kept between two ruins, round the pyramid, and off a route's line; round a terrace and its run-up. */
export const RUIN_GAP = 1.5;
export const TEMPLE_GAP = 2.5;
export const ROUTE_CLEAR = 2.5;
export const TERRACE_GAP = 2;

/** Palms standing in each clearing (cover, solid trunks), and boulders. */
export const CLEAR_PALMS: Range = [2, 5];
export const CLEAR_ROCKS: Range = [1, 2];
export const CLEAR_ROCK_R: Range = [1.4, 2.4];
export const CLEAR_ROCK_H: Range = [1.6, 3];

/** The eye on the pyramid's top and on its shrine, over what it stands on: it must not see a flag. */
export const EYE = 1.6;
