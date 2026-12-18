// King of the hill's numbers (zone/, the mode agreed by the user on 2026-12-18; the figures set by
// the main session on the user's delegation, the same day).

/** The zone's radius, metres: a vertical cylinder round its centre. */
export const ZONE_R = 6;

/** How high the zone reaches over its floor, metres: a body whose feet are higher is out. */
export const ZONE_H = 4;

/**
 * How far under the zone's floor feet still count, metres: the relief slopes away round a centre
 * that stands on it (Landfall), and a body there is in the zone all the same.
 */
export const ZONE_BELOW = 1;

/** Seconds a team must hold the zone to win at once (Rules.scoreLimit in this mode). */
export const ZONE_SCORE = 90;

/** Seconds a match lasts (Rules.timeLimit in this mode): the longer holder wins, a tie is a draw. */
export const ZONE_TIME = 300;

/**
 * Who holds the zone, as the snapshot tells it (Snapshot.zone): a team (0 red, 1 blue), both teams
 * inside at once, or nobody. Only a team alone in it scores.
 */
export const HOLD = { RED: 0, BLUE: 1, CONTESTED: 2, EMPTY: 3 } as const;

/** How far over the higher flag stand the floor under the zone's centre is looked for, metres. */
export const ZONE_LOOK = 3;

/** How far from the stands' middle a floor is looked for when that middle is over a gap, metres. */
export const ZONE_REACH = 40;
