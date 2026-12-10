// The xenomorph's deltoids as numbers (deltoid.ts bakes them): metres on its rest skeleton, about
// each shoulder joint (y up, x out from the middle, z back).
//
// 2026-12-10 (the user: the shoulders read as a flat horizontal shelf; "two muscular balls where
// the arm meets the trunk", the arm and the shoulder one muscular mass with visible bands, as on
// the reference sculpt). The trunk's rings round the shoulder are horizontal, so a cap made of
// them stood out as a flange; each deltoid is a ball of its own instead, round over the joint,
// drawn down the arm's outside into a point, its bands running down it to that point.

/** Its radius over the joint, across. */
export const DELTOID_R = 0.062;
/**
 * Its middle from the joint: out, up (negative: below), and back. 3 cm in from it (the user,
 * 2026-12-10: "it only needed to move [...] further inward and melt into the mass", then "a few
 * centimetres"; 0.012 out before, the ball hung outside the trunk; 10 cm in left it on the chest
 * and the shoulder's corner bare).
 */
export const DELTOID_AT = [-0.018, 0.018, 0.004];
/** How much deeper than wide it is (front to back), and how much less it reaches inward. */
export const DELTOID_DEEP = 1.2;
export const DELTOID_IN = 0.75;
/**
 * Its lower half drawn down the arm this many times the radius, narrowing into the point where it
 * grips the bone (its V on the upper arm's outside), its lower point this far out over the arm.
 */
export const DELTOID_DOWN = 2.1;
export const DELTOID_TAPER = 0.45;
export const DELTOID_TIP = 0.02;
/**
 * Its bands: how many round it, flat facets with a groove at each one's edge this share of the
 * radius deep, their crests raised by DELTOID_CREST of that (less than the arm's ARM_CREST: on
 * the round ball the crests stood out as points). Near and close only.
 */
export const DELTOID_BANDS = 9;
export const DELTOID_GROOVE = 0.16;
export const DELTOID_CREST = 0.25;
/**
 * Where the bands fade in, radians round from its top, and over how much: its crown smooth (round
 * the pole, crowded, they drew a crown of points as the arm swung back).
 */
export const DELTOID_CROWN = [0.75, 0.8];
/** The arm's share of its top (the collarbone's the rest): it shrugs with the shoulder, the arm's below. */
export const DELTOID_TOP = 0.55;
/**
 * And the share of that the arm keeps: all of it while the ball caps the arm's top 3 cm in (0.25
 * when it sat 10 cm in, over the chest, where the arm's swing dragged it through the trunk).
 */
export const DELTOID_SWING = 1;
/** Its rows from its top to its point, and its sides round, per level of detail (far, near, eye, close). */
export const DELTOID_ROWS = [5, 9, 0, 13];
export const DELTOID_SIDES = [9, 18, 0, 36];
/**
 * Melted into the mass (the same words): a separate ball met the trunk at a crease, a hard line
 * round it. graft() joins the two as a smooth union, a fillet GRAFT[0] wide (metres, on its own
 * skeleton); the ball's shape away from it is left as it is.
 */
export const GRAFT = [0.05];
/** The other surface's points round each one that give the plane it is measured from. */
export const GRAFT_NEAR = 4;
