// The glove's gear and the xeno's sinews as numbers (gear.ts builds them): metres in the
// hand's space (x toward the thumb, y the back, z toward the fingers) unless said.

/**
 * The xeno's sinews: how far over the back of the hand they lie; how far along the finger's
 * first bone their two last points are and how high on it (of its half thickness); where along the
 * hand their points back to the wrist are; and how much they are drawn in toward its middle there.
 */
export const SINEW_OVER = 0.001;
export const SINEW_ON = [0.004, 0.02];
export const SINEW_RISE = [0.86, 0.45];
export const SINEW_BACK = [0.012, 0.036, 0.06, 0.082];
export const SINEW_IN = 0.45;
/** Where the sinews' back line is measured from (the knuckles) and over what length it draws in. */
export const SINEW_ROOT = 0.092;
export const SINEW_RUN = 0.08;
/** A sinew's half thickness at the wrist (a hair) and along it, and its sides. */
export const SINEW_HAIR = 0.0008;
export const SINEW_R = 0.0031;
export const SINEW_SIDES = 5;

/**
 * The knuckles' shell: its rings across the hand (how many, the first's place, how far apart), how
 * much it swells over each knuckle (the fingers 2.25 cm apart, the index's at 3.4 cm across), where
 * along the hand it lies and how high over its back, its half height and half depth, and its sides
 * (eight: half of the ridge is sunk in the glove; 10 until the fingers' round tips, 2026-11-18).
 */
export const SHELL_RINGS = 20;
export const SHELL_FROM = -0.0475;
export const SHELL_STEP = 0.005;
export const SHELL_SWELL = 0.18;
export const KNUCKLE_X = 0.034;
export const KNUCKLE_GAP = 0.0225;
export const SHELL_Z = 0.084;
export const SHELL_OVER = 0.003;
export const SHELL_H = 0.0038;
export const SHELL_D = 0.009;
export const SHELL_SIDES = 8;
/** The ends' least thickness, of the shell's: a ring of almost nothing then a point. */
export const SHELL_END = 0.1;
/** Where across the hand the shell's ends are rounded off from, either way. */
export const SHELL_MID = 0.0005;
/**
 * The padded plate on the back of the hand: its rings along the hand and their size (no ring across
 * its middle: the back of the hand is straight under it, within 0.1 mm), how far over the back it
 * lies, its half width and its thickness, its sides, and its shade of the glove's.
 */
export const PAD_Z = [0.03, 0.031, 0.034, 0.066, 0.069, 0.071];
export const PAD_K = [0.1, 0.6, 0.92, 1, 0.75, 0];
export const PAD_OVER = 0.0004;
export const PAD_W = 0.019;
export const PAD_H = 0.0034;
export const PAD_SIDES = 12;
export const PAD_SHADE = 0.72;
/**
 * Its stitching, light dashes round it a little inside its edge: their shade of the glove's, how far
 * over the pad, the rounded rectangle they run round (3 cm by 3.4: half width, middle along the
 * hand, half length, and how square its corners are), how many, how long of each step and their
 * half width.
 */
export const STITCH_SHADE = 1.45;
export const STITCH_OVER = 0.0002;
export const STITCH_W = 0.0155;
export const STITCH_Z = 0.05;
export const STITCH_L = 0.0145;
export const STITCH_SQUARE = 0.4;
export const STITCHES = 28;
export const STITCH_DASH = 0.55;
export const STITCH_HALF = 0.0005;
/** The strap's shade of the glove's, how far past the cuff it starts, how far its edges sink in the glove, their rounding and how far they turn along the hand. */
export const STRAP_SHADE = 0.5;
export const STRAP_FROM = 0.004;
export const STRAP_SINK = 0.0004;
export const STRAP_TIP = 0.8;
export const STRAP_ROUND = 0.001;
/** A block on the strap's back: its ends' bevel (of its half width) and its sides; the buckle's half width, how much shorter than the strap and its height; a light's half sizes and height. */
export const BLOCK_BEVEL = 0.85;
export const BLOCK_SIDES = 6;
export const BUCKLE_W = 0.008;
export const BUCKLE_IN = 0.0015;
export const BUCKLE_H = 0.0016;
export const LIGHT_W = 0.0016;
export const LIGHT_H = 0.0014;
