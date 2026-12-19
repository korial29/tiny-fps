// The bots' numbers in king of the hill (bot/zone/, mode 'zone'; the figures set by the main session
// on the user's delegation, 2026-12-19).

/**
 * The share of a team's bots that cover the zone from outside it, rounded down: one of three or
 * four, two of six, none of one or two. The others go in (the main session on the user's
 * delegation, 2026-12-19).
 */
export const COVER_SHARE = 1 / 3;

/**
 * Metres past the zone's edge (ZONE_R) a covering post is looked for, at most, and at least: just
 * outside the cylinder, near enough to step in (the main session on the user's delegation,
 * 2026-12-19).
 */
export const COVER_OUT = 6;
export const COVER_IN = 1.5;

/** Points looked at on each ring round the zone for a covering post (one ring a metre). */
export const COVER_RAYS = 16;

/**
 * Metres round the zone's middle an enemy makes its covering bots turn to him while their team holds
 * it (the main session on the user's delegation, 2026-12-19).
 */
export const ZONE_NEAR = 16;

/**
 * Metres from the zone's edge a bot in it keeps its spots, and ticks it stays on its way to one
 * before it draws another: it moves about the cylinder rather than stand (the main session on the
 * user's delegation, 2026-12-19).
 */
export const SPOT_EDGE = 1.5;
export const SPOT_TICKS = 90;

/** Spots drawn at most before it falls back on the zone's middle (one off the floor or the mesh is drawn again). */
export const SPOT_TRIES = 6;

/**
 * Its chance a tick of a short hop while it walks about the zone out of a fight (the main session on
 * the user's delegation, 2026-12-19): about one a second and a half.
 */
export const HOP = 0.01;
