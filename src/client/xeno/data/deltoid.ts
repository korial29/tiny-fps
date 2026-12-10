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
/** Its middle from the joint: out, up (negative: below), and back. */
export const DELTOID_AT = [0.012, 0.018, 0.004];
/** How much deeper than wide it is (front to back), and how much less it reaches inward. */
export const DELTOID_DEEP = 1.2;
export const DELTOID_IN = 0.75;
/**
 * Its inner side above its widest drawn further in by DELTOID_RAMP[0] of the radius and down by
 * [1], the most at its inner middle: a slope from its top down into the trapezius (2026-12-10, the
 * user: grown out of the body; its inner side stood as a wall over the trapezius, a dark rim).
 */
export const DELTOID_RAMP = [0.5, 0.5];
/**
 * Its lower half drawn down the arm this many times the radius, narrowing to DELTOID_END of it,
 * about the arm's own width there, its last row under the arm's skin (2026-12-10, the user: grown
 * out of the body; it narrowed into a point 2 cm out over the arm, a step where the arm took on:
 * 2.1, a taper of 0.45 and the point 0.02 out before; an end of 0.75 stood out of the arm's back).
 */
export const DELTOID_DOWN = 2.5;
export const DELTOID_END = 0.65;
/** Its lower end's middle this far back (negative: forward), onto the arm's, so it stays under its skin. */
export const DELTOID_SHIFT = -0.01;
/**
 * Its bands: how many round it, flat facets with a groove at each one's edge this share of the
 * radius deep, their crests raised by DELTOID_CREST of that (less than the arm's ARM_CREST: on
 * the round ball the crests stood out as points). Near and close only.
 */
export const DELTOID_BANDS = 8;
export const DELTOID_GROOVE = 0.1;
export const DELTOID_CREST = 0.25;
/**
 * Where the bands fade in, radians round from its top, and over how much: its crown smooth (round
 * the pole, crowded, they drew a crown of points as the arm swung back).
 */
export const DELTOID_CROWN = [0.75, 0.8];
/** The arm's share of its top (the collarbone's the rest): it shrugs with the shoulder, the arm's below. */
export const DELTOID_TOP = 0.55;
/** Its rows from its top to its point, and its sides round, per level of detail (far, near, eye, close). */
export const DELTOID_ROWS = [5, 9, 0, 13];
export const DELTOID_SIDES = [8, 16, 0, 32];
/**
 * Grown out of the body (the user, 2026-12-10, on the balls: "not bad! it just needs to be better
 * integrated with the rest of the body"): a separate ball met the trunk and the arm at a crease, a
 * hard line round it. graft() joins the two as a smooth union, a fillet GRAFT[0] wide (metres, on
 * its own skeleton), so the ball swells out of the trapezius, the chest, the back and the arm.
 */
export const GRAFT = [0.05];
/** The other surface's points round each one that give the plane it is measured from. */
export const GRAFT_NEAR = 4;
