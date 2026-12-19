// Landfall's buggy: its colours and the body's sizes, shared by its pieces (body.ts, hull.ts,
// cabin.ts, front.ts).
import { TWILL } from '../mesh';

export const STEEL = [0.24, 0.25, 0.28];
export const ENGINE = [0.32, 0.32, 0.34];
export const DARK = [0.06, 0.06, 0.065];
/** The armour's black: the lower hull, the frames, the bars. */
export const IRON = [0.11, 0.105, 0.1];
export const SEAT = [0.13, 0.12, 0.12];
export const LAMP = [1, 0.95, 0.8];
export const TAIL = [1, 0.1, 0.06];
export const DIALS = [1, 0.62, 0.2];
export const WHITE = [1, 1, 1];
/**
 * The cabin's sides take the team's colour darkened almost to black (white would be the team's
 * own); the bonnet, the doors and the scoop are painted in it, a little darker than the flag (the
 * user, 2026-11-28: an armoured buggy, team-coloured elements).
 */
export const PLATE = [0.07, 0.055, 0.05];
export const PAINT = [0.55, 0.55, 0.55];
/**
 * Bare brushed steel (the user, 2026-11-28): the shoulders, the nose's top and the humps,
 * matte, their streaks cut in the panels (streaks() in hull.ts); the shader's TWILL mirrors the sun
 * off a long flat panel, white one way and black the other. The round bumper takes TWILL's sheen.
 */
export const BRUSHED = [0.34, 0.34, 0.35];
export const BUMPER = [0.3, 0.3, 0.31, TWILL];

/** The beltline: the top of the hull's sides along the cabin, where its sides start. */
export const BELT = 0.34;
/** The cabin's half width at the beltline, where its hoops stand. */
export const BELT_W = 0.76;
/** Where the windscreen's foot meets the bonnet, and where the engine deck starts behind, ahead. */
export const SCREEN_A = 1.1;
export const BACK_A = -1.3;

/**
 * The hull's rounding (the user, 2026-12-19: "pas de surface carrée", no square surface): the
 * chamfer under the rocker, how far the doors bow out at their middle (a curve through DOOR_STEPS
 * points at each level of detail), how high the bonnet and the
 * deck crown over their edges, how far the shoulder's curve swells from the old chamfer toward the
 * corner it cut (0 the chamfer, 1 the square corner), and the points inside that curve at each
 * level of detail.
 */
export const BELLY = 0.05;
export const DOOR_BOW = 0.03;
export const DOOR_STEPS = [0, 1, 3];
export const DOOR_TALL = 0.3;
export const CROWN = 0.03;
export const SWELL = 0.55;
export const SHOULDER_STEPS = [0, 1, 2];
/**
 * The hull's ends close in (the same day): over its last `back` m each end rolls in on a quarter
 * round, `plan` m off its widest point in plan (the corners' radius seen from above) and `tuck` m
 * off its top and bottom; its plate then curves back `tumble` m at its top and bottom edges from
 * its middle height. Through END_STEPS rings at each level of detail (-1: far off, the last span
 * between stations slopes in).
 */
export type End = { back: number; plan: number; tuck: number; tumble: number };
/** The nose's corners, about 10 cm round; its grille's plate stays flat for its bars. */
export const NOSE_END: End = { back: 0.1, plan: 0.1, tuck: 0.04, tumble: 0 };
/** The tail's corners, about 14 cm round, its plate bowed (no grille, only its lamps). */
export const TAIL_END: End = { back: 0.16, plan: 0.14, tuck: 0.05, tumble: 0.05 };
export const END_STEPS = [-1, 1, 3];
/**
 * The bonnet's scoop and humps, rounded (the same day): their arches' points at each level of
 * detail, how square their sections are (1 an ellipse, under it squarer), and how much narrower
 * their tops are than their feet.
 */
export const ARCH = [4, 7, 9];
export const ARCH_E = 0.6;
export const ARCH_TAPER = 0.18;
