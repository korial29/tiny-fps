// The rocket launcher's tuned numbers (its rockets, drum, collar and screen), read by its builders; where its parts are stays in constants.ts.
import type { Vec3 } from '../../mesh';
import { AXIS_AHEAD, AXIS_UP, DRUM, NOSE, ROCKET_LEN, ROCKET_W } from './constants';
/** The screen on it: half its width at the foot and at the top, from and to up the slope. */
export const SCREEN = [0.0535, 0.0435, 0.0045, 0.035];
/** Two steel guards fixed to the collar outside the drum, and one under it: their middles' angle, their half angles. */
export const GUARDS = [
  [196, 17],
  [270, 22],
  [344, 17],
];

/**
 * The steps of a load, as shares of it: the drum turns a sixth, then the trough's rocket slides into
 * the barrel that came round, ramming home at `home`, and the one behind it comes up the trough.
 */
export const LOAD_STEPS = { turn: [0.04, 0.46], slide: [0.4, 0.8], home: 0.8, follow: [0.62, 1] };
/** How far past its stop the drum goes before it settles, as a share of a turn. */
export const OVER = 0.07;

export const HUB = 0.0435;
/** How much of a fin's outer edges is cut off close up. */
export const EDGE = 0.0016;

/** Its radius and its length. */
export const GRENADE = { r: 0.0235, long: 0.066 };

/** The band: from and to, back from the tip. */
export const BAND: [number, number] = [0.04, 0.054];
export const TAIL = 0.043;

/** A light's radius and the step between two, on the slope (u right, v up it), and the row's height. */
export const [R, STEP, V] = [0.0055, 0.0156, (SCREEN[2] + SCREEN[3]) / 2];
/** A lit light's ice blue, and an empty one's faint glass. */
export const ON = [0.45, 0.95, 1.3];
export const OFF = [0.04, 0.075, 0.095];
/** Off the glass, metres. */
export const LIFT = 0.0008;

/** Radius by the distance back from the nose's tip. */
export const BODY: [number, number] = [NOSE, ROCKET_W];
export const TIP: [number, number][] = [
  [0, 0],
  [0.0005, ROCKET_W * 0.62],
  [0.006, ROCKET_W * 0.86],
  [NOSE, ROCKET_W * 0.9],
];
/**
 * The lengths a rocket is cut to, longest first: one that comes up from inside the collar is no
 * longer than what of it is out, so that its tail never shows behind the collar (TAIL: the collar
 * closes round the upper barrels that far ahead of its back face).
 */
export const CUTS = [ROCKET_LEN, 0.155, 0.13, 0.105, 0.08, 0.055, 0.03];

/**
 * A fin's outline by how far ahead it is: from and to (out of the axis), and half its width at both.
 * Its front is cut square and thick, a chisel rather than a swept blade.
 */
export const FIN: [number, number[]][] = [
  [0.06, [0.034, 0.089, 0.0025, 0.0085]],
  [0.24, [0.034, 0.089, 0.0025, 0.0085]],
  [DRUM.tip, [0.058, 0.087, 0.0022, 0.006]],
];
/** Where the drum's origin is in the gun's space. */
export const DRUM_AT: Vec3 = [0, AXIS_UP, -AXIS_AHEAD];

/**
 * The bar under the drum the front grip hangs from (ROCKET_FORE, the user, 2026-12-22): its half
 * width, its bottom and top below the drum's axis (under the steel guard round the barrels), from and
 * to ahead of the collar's back face, and the top of the web that ties it to the collar's foot.
 */
export const FORE_BAR = [0.014, -0.122, -0.104, 0.004, 0.232, -0.086];
/**
 * The sight on the collar's upper left (the user, 2026-12-22: the launcher had none, and on the
 * shoulder his right eye sat 13-18 cm off its line): an optic raised on a bracket out to where the
 * right eye is when he shoulders it. `at`: its axis, right of and up from the drum's (metres);
 * `rings`: its outline from the eyecup forward, [ahead of the collar's back face, radius]; `rail`:
 * the rail it clamps to on the collar's left slope, [x, z] of its middle, its half width and height,
 * from and to ahead; `arm`: the bracket's half length along the gun and its thickness.
 */
export const SIGHT = {
  at: [-0.18, 0.1] as [number, number],
  rings: [
    [0.035, 0],
    [0.035, 0.016],
    [0.039, 0.0205],
    [0.058, 0.0205],
    [0.064, 0.0145],
    [0.136, 0.0145],
    [0.146, 0.0195],
    [0.179, 0.0195],
  ] as [number, number][],
  rail: [-0.07, 0.058, 0.01, 0.004, 0.034, 0.068],
  arm: [0.042, 0.068],
};
