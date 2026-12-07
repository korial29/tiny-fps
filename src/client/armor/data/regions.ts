// The plates' swells as numbers (regions/chest.ts, arm.ts and legs.ts shape them): metres on the
// man's rest skin, angles in degrees round the trunk or the arm.

/** The pecs: each lobe this far out of the middle and this wide; rising between these heights, fading to the collar between those. */
export const PEC_X = 0.072;
export const PEC_W = 0.06;
export const PEC_RISE = [1.3, 1.36];
export const PEC_FADE = [1.41, 1.48];
/** Her cups: each this far out of the middle and this wide; their half height under CUP_Y and over it. */
export const CUP_X = 0.068;
export const CUP_W = 0.038;
export const CUP_UNDER = 0.036;
export const CUP_OVER = 0.06;
/** The chest plate's top at the front's sides and how far its neck's V dips at the middle; how fast the V turns round (of the angle). */
export const CHEST_TOP = 1.5;
export const NECK_V = 0.045;
export const NECK_TURN = 1.4;
/** How sharply the armhole drops from the plate's top. */
export const ARMHOLE_DROP = 0.7;
/** The belly plate's dome: its half width, its middle's height and its half height. */
export const BELLY_W = 0.15;
export const BELLY_Y = 1.085;
export const BELLY_H = 0.1;
/** The knee pad's dome: up to 5 mm out (8 until the knee under it got leaner, 2026-11-19: it stood out as a ball), this far out of the middle and this wide, at the kneecap's height and this high. */
export const KNEE = 0.005;
export const KNEE_X = 0.1;
export const KNEE_W = 0.06;
export const KNEE_Y = 0.512;
export const KNEE_H = 0.048;
/** How high the briefs' opening rises over the thigh's inside, its share of the way. */
export const INSIDE_RISE = 0.95;
/** The vambrace: its flare between these heights; its ridge this wide past the cuff, rising and ending between these heights. */
export const FLARE = [1.09, 1.15];
export const RIDGE_EDGE = 0.008;
export const RIDGE_RISE = [0.985, 0.998];
export const RIDGE_END = [1.12, 1.135];
