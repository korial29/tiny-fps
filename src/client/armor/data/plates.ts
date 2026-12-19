// The plates' walls, rims, scratches and colours as numbers (cooking.ts, rim.ts, scratches.ts,
// wear.ts and clip.ts build them): metres on the man's rest skin.

/** A plate's walls: its colour a shade down, and how high their foot stands off the skin. */
export const WALL_SHADE = 0.75;
export const WALL_FOOT = 0.0015;
/** A trunk triangle faces out of the trunk past this (the cosine): one that faces up or down has no rim to tell. */
export const FACES_OUT = 0.3;
/** How far over its region's heights a triangle may still be clipped by it. */
export const SPAN_PAD = 0.003;
/** Two limits meet at a corner unless their normals are this near one way or past this the other. */
export const LIMITS_ALIKE = 0.97;
export const LIMITS_APART = -0.5;
/**
 * A rivet: its inner ring against its radius, the outer ring's and the inner's slopes, the inner
 * ring's height against the rivet's, its two rings' shades against the rim's.
 */
export const RIVET_INNER = 0.6;
export const RIVET_SLOPE = 1.3;
export const RIVET_TOP_SLOPE = 0.7;
export const RIVET_TOP = 0.78;
export const RIVET_SHADE = 1.05;
export const RIVET_TOP_SHADE = 1.2;
/** The spine's ridge is lower where it runs into the rim: from half the lip's width, over 2.5 of them. */
export const RIDGE_FROM = 0.5;
export const RIDGE_OVER = 2.5;
/**
 * A scratch or a detail stands this far off its plate; a raised detail past this height has walls
 * a shade down, their foot this far under its top; a scratch is this long (and up to this much
 * longer), this wide (and this much more), its parts overlapping this much.
 */
export const OVER_PLATE = 0.0008;
export const RAISED = 0.001;
export const RAISED_SHADE = 0.6;
export const RAISED_FOOT = 0.001;
export const SCRATCH_L = 0.008;
export const SCRATCH_L_MORE = 0.022;
export const SCRATCH_W = 0.0005;
export const SCRATCH_W_MORE = 0.0006;
export const SCRATCH_OVERLAP = 0.0008;
/** The scratches on a plate lighter than this are grey, else white. */
export const LIGHT_PLATE = 0.55;
/**
 * Plates darker than this at their brightest (the Dictator's burnished near black, dictator/data.ts)
 * are scratched in their own colour brightened by DARK_SCRATCH, not in white: white streaks read as
 * noise on them (2026-12-19).
 */
export const DARK_PLATE = 0.12;
export const DARK_SCRATCH = 2.4;
/** The accent when none is given: a light grey. */
export const ACCENT = [0.8, 0.8, 0.82];
