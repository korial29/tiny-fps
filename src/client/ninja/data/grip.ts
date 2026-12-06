// The ninja's own hold of his thrown weapons in first person as numbers (grip.ts plays them):
// camera space (right, up, forward from the eye, m) unless said.
import type { Vec3 } from '../../mesh';
import { AT, PACE } from '../motion';

/** The fingers up, left and forward, the back of the hand turned to the eye (made unit). */
export const FING_WAY: Vec3 = [-0.45, 0.63, 0.63];

/**
 * How far the handle leans across the fist toward the fingertips, radians: further than a gun's
 * grip (0.55, wield()), so that the forearm runs out to the right under the blade's line rather
 * than back toward the eye, and the right wrist stays in view for the left palm to rest on.
 */
export const LEAN = 0.8;

/** The shuriken pinched: the hand a little more open; the handle's way made unit. */
export const PINCHED_AT = [-0.01, -0.175, 0.38] as Vec3;
export const PINCHED_G = [-0.98, -0.06, 0.12] as Vec3;
export const PINCHED_CURL = 0.7;

/** In the fist: how far along the fingers from the wrist and toward the palm (FIST). */
export const IN_FIST = [0.078, -0.022];
/**
 * The shuriken pinched on the thumb's side, half of it behind the fist: back along the blade and
 * toward the palm (heldNinja() lifts it 3 cm off the back of the hand and 5 cm toward the thumb,
 * as in the gun's grip).
 */
export const PINCH = [-0.01, -0.045];

/**
 * How the fist floats in its hold (the user, 2026-12-03: human, never still): the breath and drift
 * of idle() and the stride's sway (swayOf()), with a faint tremor of the strain of holding it
 * (strain() at this effort): a millimetre or two, a quarter of a degree.
 */
export const FLOAT = 0.3;

/**
 * The hands' life at rest (the user, 2026-12-03: more human), on top of swayOf()'s: a breath every
 * four seconds (BREATH_HZ) lifting the fists 3.5 mm either way and rolling them forward with it; a
 * slow drift side to side, 5 mm either way at 0.1 Hz; a shift of the weight now and then (a sine
 * cubed, so it dwells and then goes); the wrist turning the blade a few degrees out of step with
 * them. Rates that share no common beat, so the eye catches no loop. `still` fades it as he walks.
 */
export const LIFE = {
  breath: 0.0035,
  nod: 0.03,
  drift: 0.005,
  shift: [0.004, -0.002] as [number, number],
  yaw: 0.045,
  roll: 0.035,
  /** The stride's sway on the hands, against the yumi's (SWAY). */
  stride: 1.25,
};
/**
 * Its waves, each [rate (Hz), phase (rad)], a second one [share, rate, phase]: the drift and its
 * second, the shift, the yaw and its second, the roll; how much of the breath goes forward, and
 * how much rolls the hand.
 */
export const WAVES_DRIFT = [0.1, 0.9];
export const WAVES_DRIFT2 = [0.35, 0.157, 2.3];
export const WAVES_SHIFT = [0.037, 0.4];
export const WAVES_YAW = [0.13, 1.1];
export const WAVES_YAW2 = [0.4, 0.29];
export const WAVES_ROLL = [0.083, 2.7];
export const WAVES_FORWARD = 0.4;
export const WAVES_ROLL_BREATH = 0.5;
/** How fast the life fades out as the stride grows (still = 1 - its amplitude times this). */
export const WALK_STILL = 4;

/** How much further a bomb's weight sways the hand. */
export const HEFT = 1.9;

/**
 * The way the hand comes up into its hold as it is taken (`take` 0 to 1): bowed out to the right,
 * down and back at its middle, so it swings in rather than slides; the wrist trails, the fingers
 * down, and catches up at the end.
 */
export const TAKE = { bow: [0.05, -0.04, -0.03] as Vec3, wrist: [0, -0.5, -0.3] as Vec3 };
/** Under this share taken, the hold is not drawn. */
export const UNTAKEN = 0.002;

/**
 * The settle of the hand back in its hold after a throw: a dip that overshoots the hold and dies
 * away (metres in camera space at its start, its rate in radians a second and its decay a second).
 */
export const SETTLE = { by: [0.006, -0.014, 0.008] as Vec3, rate: 13, decay: 6 };
/** How far back the hand is when the settle starts, and how many seconds later it is over. */
export const [SETTLE_FROM, SETTLE_SPAN] = [2 / 3, 1.5];

/** The elbow's way in the hold: down and out to the right, on the forearm's line from the wrist. */
export const ELBOW: Vec3 = [0.6, -1, -0.3];

/** How far out the fingers fan as the hand opens at the end of a throw (hands()' spread). */
export const OPEN_SPREAD = 2.2;
/** How closed the open hand is. */
export const OPEN_CURL = 0.08;
/** Seconds the hand takes to open from the release, and to close on the next one before it has it. */
export const [OPENING, CLOSING] = [0.04, 0.08];

/** The handle's way as a throw goes: up and forward as a gun's grip (throwArm()'s), made unit. */
export const UP_WAY: Vec3 = [0, 1, 1];

/**
 * The own view's flat backhand flick of a shuriken (the user, 2026-12-03: natural and human), from
 * the click: gathered in before the left of the chest, the wrist cocked back and held a moment,
 * then flicked out ahead and to the right. Its keys after the hold: the time (s; the release at
 * AT.SHURIKEN), the hand, the elbow's way, the handle's way (made unit; UP_WAY as it goes) and the
 * pace of the leg into it (motion.ts PACE).
 */
export const FLICK_KEYS = [
  [0.06, [-0.06, -0.165, 0.35], [0.6, -1, -0.1], [-0.8, -0.3, 0.2], PACE.IN],
  [0.11, [-0.13, -0.15, 0.3], [0.6, -1, 0], [-0.6, -0.5, -0.4], PACE.OUT],
  [0.135, [-0.135, -0.147, 0.295], [0.6, -1, 0], [-0.58, -0.5, -0.45]],
  [AT.SHURIKEN, [0.05, -0.14, 0.46], [1, -0.6, 0], [0.2, 0.3, 1], PACE.IN],
  [0.25, [0.19, -0.14, 0.55], [1, -0.6, -0.3], UP_WAY, PACE.OUT],
  [0.32, [0.2, -0.16, 0.52], [1, -0.6, -0.3], UP_WAY],
] as [number, Vec3, Vec3, Vec3, number?][];
export const FLICK_IN = 0.001;
export const FLICK_OUT = [0.32, 0.74] as [number, number];
export const FLICK_FADE = 0.03;
