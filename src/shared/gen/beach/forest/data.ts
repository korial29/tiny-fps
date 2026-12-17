// The numbers of a generated Landfall's forest seed (the user, 2026-12-17: on some seeds the play
// goes inland, into clearings joined by wide paths among the trees, round a plaza with a stepped
// pyramid in ruins): close fights among trunks and stones against the open beach's long ones. Red's
// half, x and z as the map's; blue's is the mirror, the plaza and the pyramid across the line.
// No DOM, no Node API.
import type { Range } from '../../random';

/** The share of seeds that go inland (the user, 2026-12-17: about one in three); one whose layout fits on none of its sands stays a beach. */
export const FOREST_CHANCE = 1 / 3;
/** Layouts tried before a seed gives up its forest and stays a beach. */
export const LAYOUTS = 12;

/** A path's width: wide, two runners abreast with room to dodge. */
export const PATH_W: Range = [6, 8];
/** Where a path leaves the sand, x: before the first palms, which stand at 90. */
export const MOUTH_X = 86;
/** The route's point on the sand before a path's mouth, x. */
export const SHORE_X = 83;

/** The plaza round the pyramid: its west edge, its east edge, its half width along z. */
// Deep enough in that the trees between it and the sand hide the flags from the pyramid's top.
export const PLAZA = { x0: [118, 122] as Range, x1: 148, half: [22, 28] as Range };
/** The first clearing off the plaza, red's: its west edge, its width, the gap from the plaza, its depth along z. */
export const CLEAR_A = {
  x0: [106, 112] as Range,
  w: [14, 20] as Range,
  gap: [6, 10] as Range,
  h: [12, 16] as Range,
};
/** The second, deeper in: its west edge, width, its z from the first's, its depth. */
export const CLEAR_B = {
  x0: [136, 142] as Range,
  w: [12, 16] as Range,
  dz: [-2, 4] as Range,
  h: [12, 16] as Range,
};
/** No clearing past this z (the camp's forest stays whole). */
export const LAST_Z = 202;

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
/** Room kept between two ruins, round the pyramid, and off a route's line. */
export const RUIN_GAP = 1.5;
export const TEMPLE_GAP = 2.5;
export const ROUTE_CLEAR = 2.5;

/** Palms standing in each clearing (cover, solid trunks), and boulders. */
export const CLEAR_PALMS: Range = [2, 5];
export const CLEAR_ROCKS: Range = [1, 2];
export const CLEAR_ROCK_R: Range = [1.4, 2.4];
export const CLEAR_ROCK_H: Range = [1.6, 3];

/** The eye on the pyramid's top and on its shrine, over what it stands on: it must not see a flag. */
export const EYE = 1.6;
