// A crawler's burst in numbers (splash.ts). The user, 2026-12-12: the first one, round black dots and
// thin drops, was too faint: it must read from 8 to 10 m, in the Husk's own colours, with a thick
// splash of ichor and a short-lived splat on the ground. No damage, no acid.

/** Its pieces: SHARDS of its plates and LEGS of its legs, all gone PIECE_LIFE seconds after the burst, shrinking over the last PIECE_FADE. */
export const [SHARDS, LEGS, PIECE_LIFE, PIECE_FADE] = [13, 7, 1.5, 0.3];
/** A shard's reach from its middle, least and most (metres; the sizes lean to the small), its thickness and its cup, shares of it. */
export const [SHARD_MIN, SHARD_MAX, SHARD_THICK, SHARD_CUP] = [0.05, 0.17, 0.12, 0.22];
/** A leg piece's length, least and most (metres). */
export const [LEG_MIN, LEG_MAX] = [0.16, 0.34];
/** How fast the pieces fly off, sideways and up, least and most (m/s), and the pull on them and on the ichor (m/s²). */
export const [FLING, FLING_UP, PULL] = [[0.7, 2.6], [1.2, 3.6], 12];

/** Its ichor, pale green and wet (lit, in the glossy layer), and the thin of it, at the rim of its mark. */
export const [ICHOR, ICHOR_RIM] = [
  [0.6, 0.88, 0.32],
  [0.3, 0.5, 0.13],
];
/**
 * The splash spreads over SPREAD seconds, then falls, gone GLOB_LIFE seconds after the burst. The
 * thick of it (mass.ts) is MASS_R metres round, its longest finger MASS_REACH beyond.
 */
export const [SPREAD, GLOB_LIFE, MASS_R, MASS_REACH] = [0.2, 0.85, 0.16, 0.56];
/** Its FINGERS, the shortest FINGER_REACH of the longest, blunt to sharp, on a skin of SKIN points round and rings down. */
export const [FINGERS, FINGER_REACH, FINGER_SHARP, SKIN] = [22, 0.1, [12, 60], [36, 22]];
/** GLOBS drops thrown clear of it, GLOB_REACH metres out and GLOB_R thick, the farthest the thinnest. */
export const [GLOBS, GLOB_REACH, GLOB_R] = [30, [0.4, 0.95], [0.02, 0.085]];

/**
 * Its mark on the floor under it, at most MARK_DROP metres down: MARK_R metres across its middle,
 * spread over MARK_GROW seconds once the ichor has fallen, gone MARK_LIFE seconds after, drying
 * up over the last MARK_FADE; SPOTS drops of it round it.
 */
export const [MARK_R, MARK_GROW, MARK_LIFE, MARK_FADE, MARK_DROP, SPOTS] = [0.6, 0.15, 4, 1, 4, 8];

/** Bursts alive at once at most: the oldest goes first. */
export const MAX_BURSTS = 8;
/** Metres from the eye the round pieces take the finer level of detail under. */
export const FINE = 5;
