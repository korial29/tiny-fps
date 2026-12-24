// The landing's points to take as the player sees them (the user, 2026-12-24: "add the points to
// capture as in the control mode, stay a certain time on the zone: the objective is not clear at
// all"). The figures are the main session's.

/** The ring on the ground: its width, its height over the floor, metres, and its sides. */
export const RING = { wide: 0.45, up: 0.06, sides: 56 } as const;

/**
 * How far over and under the zone's foot the floor under the ring is looked for, metres: under the
 * casemates' roof, and no further than feet still count. No floor there (the cliff's edge): no ring.
 */
export const FLOOR = { over: 1.8, under: 2 } as const;

/** Metres over a point's foot its mark aims at: over the heads of who stands in it. */
export const MARK_UP = 3;
/** The summit's sign on its badge and on the score bar's chip; a bunker's is its number. */
export const SUMMIT_SIGN = '★';
