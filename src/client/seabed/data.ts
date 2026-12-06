// Landfall's seabed in numbers (docs/BEACH.md, the user, 2026-11-27): how many pebbles, shells and
// clumps of kelp, where they lie, and their colours. Metres unless said.
import { FRAME } from '../../shared/beach';

// --- index.ts ---

/** How many of each on one half of the map: groups of pebbles, shells, clumps of kelp. */
export const [PEBBLE_GROUPS, SHELLS, CLUMPS] = [45, 150, 30];
/** The bed's x range searched, metres: from the deep out to just past the waterline (FRAME.shore). */
export const [X0, X1] = [-26, FRAME.shore + 3];
/** Kelp grows where the bed is at least this deep, metres, and its tips stay this far under the surface. */
export const [KELP_DEPTH, KELP_CLEAR] = [1.2, 0.25];
/** Stones: grey granite, a sandy brown, a pale quartz and a dark basalt from the volcano. */
export const STONES = [
  [0.46, 0.45, 0.43],
  [0.5, 0.42, 0.32],
  [0.75, 0.73, 0.68],
  [0.2, 0.2, 0.21],
];
/** Shells: cream, a sunset pink, an orange and a slate blue (a mussel's). */
export const SHELL_TINTS = [
  [0.86, 0.8, 0.68],
  [0.86, 0.6, 0.56],
  [0.84, 0.56, 0.34],
  [0.24, 0.26, 0.34],
];
/** Laminaria's olive brown, and its paler, yellower tips. */
export const [KELP, KELP_TIP] = [
  [0.22, 0.18, 0.06],
  [0.42, 0.36, 0.12],
];
