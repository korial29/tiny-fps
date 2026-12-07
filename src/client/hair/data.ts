// The woman's hair as numbers (strands.ts lays its shell, locks and cards): metres on the man's
// head at rest, angles in radians round it from the front.
import type { Vec3 } from '../mesh';

/** The shell's top, under the crown; its lowest over LOWEST; how its rows fall from it (an exponent on their share). */
export const TOP_IN = 0.012;
export const LOWEST_CLEAR = 0.007;
export const FALL = 0.85;
/** The shell's columns round the head and rows down it: dense (the close hair's underlayer), fine, far. */
export const DENSE_COLS = 88;
export const DENSE_ROWS = 16;
export const FINE_COLS = 44;
export const FINE_ROWS = 9;
export const FAR_COLS = 12;
export const FAR_ROWS = 5;
/** The undercut's long side, where its ends are loose: past this angle. */
export const UNDERCUT_SIDE = 0.3;
/**
 * The locks (the user, 2026-11-12): ridges that run down the shell, wavering, a groove between two
 * of them; fuller to the ends. How far they waver and how fast down the shell; a far shell's ridge,
 * flat; how sharp a ridge's crest is, its relief, and how much of it the root keeps (the rest
 * grows down the lock); how far a loose end's tip reaches under the shell.
 */
export const RIDGE_WAVE = 1.3;
export const RIDGE_RUN = 3.2;
export const RIDGE_MEAN = 0.6;
export const RIDGE_SHARP = 0.7;
export const RELIEF = 0.0065;
export const RELIEF_ROOT = 0.25;
export const RELIEF_GROW = 0.75;
export const TIP_CUT = 0.016;
/** The last row tucks the shell's edge in to the scalp: this much lower, this far off it, this light. */
export const TUCK_DROP = 0.004;
export const TUCK_OFF = 0.0015;
export const TUCK_LIGHT = 0.6;
/**
 * Lighter where the light catches the top's turn (a bell this far down and this wide), darker to
 * the ends; strands round it: [base, top's catch, its place, its width, ends' fall, ridge's base, ridge's share].
 */
export const SHEEN = 0.78;
export const SHEEN_TOP = 0.34;
export const SHEEN_AT = 0.3;
export const SHEEN_W = 0.22;
export const SHEEN_FALL = 0.12;
export const SHEEN_RIDGE = 0.58;
export const SHEEN_RIDGE_K = 0.5;
/** A loose style's lower part swings with the run, as its cards do: from this far down, over this much, how sharply, how much. */
export const SWING_FROM = 0.45;
export const SWING_OVER = 0.75;
export const SWING_SHARP = 1.6;
export const SWING = 0.6;
export const SWING_ROOT = 1.5;
/** The crown's ring closes the shell: under the top, over the cap, how far ahead, how light; the sheet's middle. */
export const CROWN_IN = 0.002;
export const CROWN_UP = 0.001;
export const CROWN_AHEAD = 0.012;
export const CROWN_LIGHT = 0.95;
export const MIDDLE: Vec3 = [0, 1.7, 0.005];
/** Sides round a lock, close and far. */
export const LOCK_SIDES = 10;
export const LOCK_SIDES_FAR = 6;
/**
 * The ponytail: where it leaves the back of the head (height, off the scalp), its path from there
 * ([up, back, radius]), how much wider than deep, how light.
 */
export const PONYTAIL_AT = [1.742, 0.01];
export const PONYTAIL = [
  [0, -0.004, 0.012],
  [0.012, 0.026, 0.019],
  [-0.012, 0.05, 0.021],
  [-0.05, 0.054, 0.019],
  [-0.08, 0.046, 0.014],
  [-0.1, 0.038, 0.005],
];
export const PONYTAIL_WIDE = 1.15;
export const PONYTAIL_LIGHT = 0.95;
/**
 * The bun: where it sits, its radius, the arc of its ball (from, over) leaning back and up off the
 * head by this much (and more along it), how much wider than deep, how light, how little it swings.
 */
export const BUN_AT = [1.752, 0.012];
export const BUN_R = 0.034;
export const BUN_FROM = 0.08;
export const BUN_ARC = 0.84;
export const BUN_LIFT = 0.012;
export const BUN_BACK = 0.012;
export const BUN_WIDE = 1.1;
export const BUN_LIGHT = 0.92;
export const BUN_SWING = 0.15;
/**
 * The braid: where it starts, its knots close and far, how far down it hangs, its bow (how far,
 * how much of a half turn), how far it comes in, its radius and how much thinner at its end; how
 * much wider than deep, how light, how knotted.
 */
export const BRAID_AT = [1.726, 0.008];
export const BRAID_KNOTS = 9;
export const BRAID_KNOTS_FAR = 5;
export const BRAID_DROP = 0.062;
export const BRAID_OUT = 0.012;
export const BRAID_BOW = 0.014;
export const BRAID_BEND = 0.6;
export const BRAID_IN = 0.016;
export const BRAID_R = 0.017;
export const BRAID_THIN = 0.007;
export const BRAID_WIDE = 1.2;
export const BRAID_LIGHT = 0.92;
export const BRAID_PLAIT = 0.22;
/**
 * The loose strands that frame the face: their points close and far, sides close and far; how
 * they come forward along them and waver, from their root at this height; off the scalp, how it
 * waves and curls out at their ends; how thin at their tips; how much wider than deep, how light.
 */
export const STRAND_POINTS = 6;
export const STRAND_POINTS_FAR = 3;
export const STRAND_SIDES = 6;
export const STRAND_SIDES_FAR = 4;
export const STRAND_IN = 0.1;
export const STRAND_WAVER = 0.07;
export const STRAND_WAVES = 5.5;
export const STRAND_ROOT = 1.742;
export const STRAND_OFF = 0.007;
export const STRAND_WAVE = 0.007;
export const STRAND_CURL = 0.012;
export const STRAND_TIP = 0.75;
export const STRAND_WIDE = 1.5;
export const STRAND_LIGHT = 0.9;
/** Each style's face strands: [side, angle from the front, length, radius]. */
export const STRANDS: number[][][] = [
  // The ponytail.
  [
    [1, 1.02, 0.115, 0.0052],
    [-1, 1.02, 0.105, 0.0052],
  ],
  // The bob: its sides are its own.
  [],
  // The bun.
  [
    [1, 0.98, 0.095, 0.004],
    [-1, 0.98, 0.12, 0.004],
  ],
  // The braid.
  [
    [1, 1.02, 0.115, 0.0052],
    [-1, 1.02, 0.105, 0.0052],
  ],
  // The undercut.
  [[1, 0.62, 0.1, 0.006]],
];
/** A pulled style ends this far short of her hairline, on the hair. */
export const LINE_SHORT = 0.002;
/**
 * Hair drawn back (pulled()): this far off the skull at the hairline, and fuller over the top by
 * the style's own, fading down the shell this sharply; a lock over the forehead stands out this
 * share of how far under the hairline it comes.
 */
export const PULLED_OFF = 0.0045;
export const PULLED_SHARP = 2.5;
export const FRINGE_OUT = 0.2;
/** The ponytail's fullness, and its lock swept across the forehead to her right: how far down, where, how wide. */
export const PONYTAIL_FULL = 0.011;
export const SWEEP = 0.024;
export const SWEEP_AT = 0.5;
export const SWEEP_W = 0.42;
/** The bun's fullness. */
export const BUN_FULL = 0.01;
/** The braid's fullness, and a lock down each temple: how far down, how far round, how wide. */
export const BRAID_FULL = 0.011;
export const TEMPLE_LOCK = 0.02;
export const TEMPLE_AT = 0.72;
export const TEMPLE_W = 0.3;
/** The bob's hem by the angle from the front: a fringe over the forehead, the sides and the back down to the jaw. */
export const BOB_HEM = [
  [0, 1.741],
  [0.5, 1.738],
  [0.82, 1.66],
  [1.05, 1.612],
  [Math.PI, 1.606],
];
/** Its thickness, and how much fuller toward its ends at the sides and back (from, to the angle). */
export const BOB_OFF = 0.011;
export const BOB_FULL = 0.012;
export const BOB_FROM = 0.5;
export const BOB_TO = 1;
/** The undercut's hem: its shaved left side, then its right where its top falls to the cheekbone. */
export const UNDERCUT_LEFT = [
  [0, 1.75],
  [0.5, 1.752],
  [0.9, 1.764],
  [2.5, 1.762],
  [Math.PI, 1.7],
];
export const UNDERCUT_RIGHT = [
  [0, 1.75],
  [0.45, 1.735],
  [0.85, 1.672],
  [1.7, 1.668],
  [2.3, 1.69],
  [Math.PI, 1.7],
];
/** Its thickness, and how much fuller its swept top (over the angles from, to), at its root and down it. */
export const UNDERCUT_OFF = 0.012;
export const UNDERCUT_FULL = 0.008;
export const UNDERCUT_FROM = -0.6;
export const UNDERCUT_TO = 0.6;
export const UNDERCUT_ROOT = 0.4;
export const UNDERCUT_GROW = 0.6;
/** The close hair a little inside the shell (about MIDDLE), so the cards stand out of it; its underlayer this dark. */
export const CLOSE_IN = 0.985;
export const UNDER_DARK = 0.6;
/** The least height of a hem, metres. */
export const HEM_LEAST = 0.01;
/** How far down from the top a strand's way runs to its end (HAIR_ROOT), metres. */
export const STRAND_SPAN = 0.3;
/** A tail's swing: the speed of its full swing (m/s), side to side, a breath standing (how far, how fast), up, back. */
export const SWAY_SPEED = 7;
export const SWAY_SIDE = 0.022;
export const SWAY_BREATH = 0.002;
export const SWAY_BREATH_HZ = 1.3;
export const SWAY_UP = 0.012;
export const SWAY_BACK = 0.02;
