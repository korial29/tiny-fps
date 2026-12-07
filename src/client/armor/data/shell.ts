// The moulded and cast plates as numbers (shell.ts fits them to the skin): metres on the man's
// rest skin, angles in radians unless said.

/**
 * The share of the skin a moulded plate may come closer to than OFF, how close it comes to any and
 * how far it stands off at most, and the least the skin must face out from the trunk's axis (the
 * cosine) to be moulded: the eye's skin (body(2)) closes the trunk with a cap over the shoulders
 * whose normals point up, and set off to the shell along them the plate rose over the head (the
 * user, 2026-11-12, climbing: "the legs go up").
 */
export const CLEAR = 0.03;
export const FLOOR = 0.004;
export const CEIL = 0.08;
export const FACING = 0.5;
/** The ninja's plates: facing out under the first, set off as unmoulded; over the second, wholly on the shell. */
export const BLEND = [0.3, 0.6];
/** How far round from the front the shell is fitted (radians): past it its polynomial runs wild. */
export const FIT = 1.35;

/** The fit's height: its middle and its unit, metres. */
export const FIT_Y = 1.35;
export const FIT_H = 0.2;
/** The trunk's skin sampled for the fit: between these heights, its depth between these. */
export const SAMPLE_LOW = 1.15;
export const SAMPLE_HIGH = 1.55;
export const DEPTH_LOW = 1.2;
export const DEPTH_HIGH = 1.5;
/** How square to the shell a normal must be before it is halved to it, fully at the second; how many halvings. */
export const TILT_FROM = 0.97;
export const TILT_TO = 0.9;
export const HALVINGS = 12;
/**
 * By the armhole, back down onto the skin (the user, 2026-11-17): from this angle round to that
 * (degrees), within this far under the chest's top to that, under the split (between these heights).
 */
export const ARMHOLE_FROM = 30;
export const ARMHOLE_TO = 50;
export const UNDER_TOP = 0.005;
export const UNDER_TOP_TO = 0.05;
export const SPLIT_FROM = 1.385;
export const SPLIT_TO = 1.405;
/** An unmoulded plate's offset, against OFF; a moulded one's not past the plate's own. */
export const UNMOULDED = 1.5;
/** Her bust as the shell has it: smooth across the sternum, up to this cosine round the sides. */
export const BUST_ROUND = 0.625;
/**
 * Her breasts on the shell (the user, 2026-11-12: a uniform dome each, a little bigger): a round
 * dome each side, `h` out at its middle (x, y) and falling to nothing `r` away, smooth at its rim;
 * it stands in for the skin's bust and bust()'s cups.
 */
export const DOME = { x: 0.07, y: 1.362, r: 0.078, h: 0.05 };
/** The ninja's vest has them a little smaller (the user, 2026-11-13): this much of their height. */
export const SLIM = 0.65;

/**
 * The marine's chest shell swells toward the shoulders (the user, 2026-11-13: the plate on over the
 * top of the pecs, near the shoulders): there the shoulder's skin stands out of the trunk's, and a
 * plate held off it stood a step over the plate under the split. `out` more, from the first angle
 * `a` (degrees) to the second and the first height `y` to the second, so the two are one surface;
 * less again up to the collar piece (`top`), which it would cover.
 */
export const SWELL = { out: 0.008, a: [32, 52], y: [1.33, 1.41], top: [1.44, 1.5] };

/** How much of SWELL is left at the collar piece's top. */
export const SWELL_TOP = 0.6;
/** The cast's second span may be stretched this far past its top. */
export const CAST_OVER = 1.2;
