// The Hunter's shoulder repeater as numbers (frame.ts, model.ts, mount.ts, view.ts and draw.ts build and play it).
import { TICK_HZ } from '../../../shared/constants/core';
import { REPEATER_COOL } from '../../../shared/repeater/constants';
import type { Vec3 } from '../../mesh';

/**
 * All of it is in the right wrist's space, as the wrist blades are (katana/wrist.ts): the hand's
 * joint is the origin, +x stands over the back of the forearm, -y runs along the fingers, -z is the
 * thumb's side. The blades' housing takes x over 0.03 and |z| under 0.04: the laser lies beside it, on
 * the thumb's side, its barrels over a runner's thumb (7.1 cm from the joint), so that neither the
 * hand nor the blades are in its line.
 */
export const BORE: Vec3 = [0.012, 0, -0.086];
/** The breech's and the muzzle's places along the forearm. */
export const [BREECH, TIP] = [0.17, -0.112];
export const MUZZLE: Vec3 = [BORE[0], TIP, BORE[2]];

/**
 * The body's sections near by, [t, half width, low, high, chamfer] from the bore's axis (hull()),
 * from a drawn-out tail to a nose that closes round the barrels: model.ts lofts it through them,
 * mount.ts sets it on the bracer.
 */
export const BODY = [
  [-BREECH, 0.007, -0.022, -0.006, 0.003],
  [-0.145, 0.013, -0.026, 0.008, 0.005],
  [-0.07, 0.0155, -0.028, 0.0125, 0.006],
  [-0.02, 0.0145, -0.026, 0.0125, 0.006],
  [0.008, 0.0115, -0.014, 0.0115, 0.005],
  [0.0125, 0.0095, -0.0115, 0.0095, 0.004],
];

/**
 * How far the barrels and the blade over them slide back into the body while another weapon is in
 * use: clear of what the hand holds, the wrist blades and the wrist computer.
 */
export const SLIDE = 0.107;

/** Seconds between two shots: the barrels turn by one of the three. */
export const BEAT = REPEATER_COOL / TICK_HZ;
/** Barrels gone by in all from the last shot to the stop. */
export const COAST = 5;

/** How bright its light is then. */
export const LIT = [0.3, 0.9, 1.7];
export const VENT = [0.06, 0.45, 1.4];

/** The slits' black. */
export const SLOT: Vec3 = [0.05, 0.055, 0.055];
/** Its light, the beams' red (the wrist computer's). */
export const RED: Vec3 = [1, 0.1, 0.06];

/** How far round the bracer (radians) the fillet's foot reaches beyond the flank's line. */
export const FLARE = 0.3;
/** How far the fillet's foot sinks into the own view's bracer. */
export const FOOT = 0.0012;

/** Where the fairing runs full along the bracer (y up from the wrist), and how far its ends slope down. */
export const [FROM, TO, SLOPE] = [0.034, 0.15, 0.02];

/** A strap's width, how far it stands off what it lies on, and its edges' slope. */
export const [STRAP, PROUD, EDGE] = [0.0105, 0.0034, 0.0011];
/** How much further it stands out halfway round, under the arm: a runner's bracer is thicker there. */
export const FAR = 0.007;

/** The right wrist then (view space: right, up, forward), and where the back of the forearm faces. */
export const WRIST: Vec3 = [0.27, -0.2, 0.52];
/** The fist turned over (the user, 2026-12-06): the back of the hand to the sky. */
export const BACK: Vec3 = [0, 1, 0];
/** A runner's right wrist then: metres out from the shoulder along the shot, and under it. */
export const OUT = [0.41, 0.15];
/** Seconds the barrels take to slide out as the laser is chosen, or back in; the arm does not move for it. */
export const RAISE = 0.2;
/**
 * The arm comes up to fire alone (the user, 2026-12-30: "ne pas mettre le poing tendu sans arrêt";
 * it was up as long as the laser was in hand). Seconds of the rise's exponential (five sixths of the
 * way on the shot's own frame, there on the third), and of the drop as the laser is put away.
 */
export const RISE = { up: 0.009, away: 0.07 };
/** Seconds after a shot within which it raises the arm: older, it was another weapon's. */
export const FRESH = 0.1;
/** Seconds it stays up after the last shot: longer than from one shot to the next with FIRE held (0.12, a rocket's 0.2). */
export const LINGER = 0.52;
/** Seconds the shoulder, the elbow and the wrist then take to go down, and how late each starts. */
export const LOWER = [0.84, 0.77, 0.7];
export const LOWER_LATE = [0, 0.055, 0.12];
/** `at` of its time each is down; it swings past its rest, `from` there, `by` of the way up at most, then settles. */
export const OVER = { at: 0.74, from: 0.5, by: 0.06 };
/** How much a burst's linger and its lowering go off those times, of them, either way. */
export const WANDER = 0.12;

/**
 * Not firing, the arm is held folded, so that he sees he has the laser (the user, 2026-12-30: "voir
 * son bras droit replié avant de tirer"): the elbow bent, the forearm up across the lower right of
 * the view, the laser's flank to the eye. `wrist` in the view (right, up, forward), `ahead` the
 * forearm's way, `back` the back of the hand's, `curl` a loose fist's.
 */
export const FOLD = {
  wrist: [0.31, -0.36, 0.52] as Vec3,
  ahead: [-0.5, 0.47, 0.66] as Vec3,
  back: [0, 0.98, -0.16] as Vec3,
  curl: 0.86,
};
/** A runner's, before his ribs: the wrist from the shoulder and the forearm's way (right, up, forward). */
export const FOLD_SEEN = {
  wrist: [-0.15, -0.23, 0.27] as Vec3,
  ahead: [-0.74, 0.24, 0.55] as Vec3,
};
/** Seconds the arm takes to fold as the laser is chosen and to leave, and how late in it the elbow and the wrist start. */
export const FOLDS = { in: 0.42, out: 0.2, late: [0, 0.12, 0.24], over: 4 };
/** The fold alive: its slow and quick drift (Hz, share), metres it wanders, the forearm's way and the hand's bend (radians). */
export const FOLD_LIFE = {
  hz: [0.61, 1.73],
  mix: 0.45,
  wrist: [0.012, 0.014, 0.01] as Vec3,
  ahead: 0.09,
  hand: [0.16, 0.12],
};
/** On the run (a whole stride's size): lower and nearer (metres), and how far the stride sways and bobs it. */
export const FOLD_RUN = {
  drop: [0.012, -0.022, -0.01] as Vec3,
  sway: 0.022,
  bob: 0.017,
  turn: 0.1,
};

/**
 * How a shot throws the own arm: seconds it lasts, metres the wrist goes back and up, and how far the
 * muzzle climbs (the slope of the forearm). A round's, then a rocket's.
 */
export const KICKS = [
  { last: 0.13, back: 0.032, up: 0.006, climb: 0.035 },
  { last: 0.5, back: 0.12, up: 0.035, climb: 0.22 },
];

export const HEATS = [0, 1, 2] as const;
