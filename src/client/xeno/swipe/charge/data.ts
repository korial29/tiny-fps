// The xeno's charged claw swipe as numbers (the user, 2026-12-22: "ajouter une charge sur l'attaque
// avec griffe, et prévoir l'animation qui va avec"): FIRE held, the hand drawn back and trembling;
// let go, the body thrown ahead behind it. charge.ts keeps its play head, view.ts poses the own
// view, body.ts the third person. The rules are the host's (shared/gun/swing.ts). Visual only.
import { CLAW_HEAVY, PUNCHES, BLOW } from '../../../../shared/constants/health';
import { HEAVY_MAX } from '../../../../shared/constants/blade';
import { TICK_HZ } from '../../../../shared/constants/core';
import type { Vec3 } from '../../../mesh';

/** A full charge, the top of the wind-up and the charged strike after its release, seconds: the host's, read. */
export const CHARGE_FULL = HEAVY_MAX / TICK_HZ;
export const TOP = PUNCHES[BLOW.CLAW_R].hold / TICK_HZ;
export const LOOSED = CLAW_HEAVY.strike / TICK_HZ;

/** How far ahead of the host's ticks the charge may be drawn, seconds: a remote's come a few at a time. */
export const LEAD = 3 / TICK_HZ;
/**
 * Seconds held at which the hand starts to draw back, and has. Not sooner, so that a tap (some 0.1 s)
 * is the plain swipe, whose look the user accepted; a longer press glides from its wind-up.
 */
export const COIL_FROM = 5 / TICK_HZ;
export const COIL_IN = 0.28;
/** The springs' rates (1/s, critically damped): into the coil, and out of one dropped. */
export const COIL_RATE = 26;
export const DROP_RATE = 13;
/** Seconds after a full charge its jerk takes (FULL_PULL), then it strains there. */
export const FULL_IN = 0.2;

/**
 * The tremble of a held charge: sines at rates that never divide each other (Hz) with their shares,
 * wandering by TREMBLE_WANDER at TREMBLE_WANDER_HZ; slow enough that each cycle has several frames
 * (the user, 2026-12-22: no jerky fingers). It grows as TREMBLE_FROM + the rest x the charge squared,
 * and by TREMBLE_FULL once it is full.
 */
export const TREMBLE_HZ = [4.7, 7.3, 9.1];
export const TREMBLE_MIX = [0.5, 0.33, 0.17];
export const TREMBLE_WANDER = 0.55;
export const TREMBLE_WANDER_HZ = 1.3;
export const TREMBLE_FROM = 0.12;
export const TREMBLE_FULL = 1.7;
/** The slow sway under it: its two rates, Hz. */
export const SWAY_HZ = [0.57, 0.91];
export const CHARGE_SEED = 5167;

// The own view: points as RAKE_*'s (x out on its own side, y up, z ahead of the eye, metres).

/**
 * The hand held: drawn back and up on its own side as the charge starts, further as it fills; in the
 * view's side, clear of the crosshair. High, near the view's top, for a more violent blow (the user,
 * 2026-12-22; it was at y 0.022), the whole claw still in view at a full charge. The left's moved by COIL_SKEW: no mirrored copies.
 */
export const COIL_START: Vec3 = [0.268, 0.052, 0.284];
export const COIL_END: Vec3 = [0.258, 0.076, 0.292];
export const COIL_SKEW: Vec3 = [-0.012, -0.004, 0.006];
/** The jerk back at a full charge, the tremble and the sway, metres at most. */
export const FULL_PULL: Vec3 = [0.006, 0.008, -0.014];
export const VIEW_TREMBLE: Vec3 = [0.0034, 0.0042, 0.003];
export const VIEW_SWAY: Vec3 = [0.006, 0.008, 0.007];
/** The striking shoulder drawn back as the hand is held, and thrust ahead behind the strike, radians. */
export const SHOULDER = [-0.12, 0.4];
/** How much of the guard's own drift and bob the held hand keeps. */
export const COIL_DRIFT = 0.55;

/**
 * The strike: along an arc bowed by LOOSE_BOW to LOOSE_END (from RAKE_END's reach with no charge),
 * braking by LOOSE_EASE into the strike's tick, creeping LOOSE_CREEP through the linger, then raking
 * down through LOOSE_THRU and back up to the guard from under it, slowly, with weight.
 */
export const LOOSE_BOW: Vec3 = [0.225, 0.15, 0.46];
export const LOOSE_END: Vec3 = [0.132, -0.012, 0.462];
export const LOOSE_CREEP: Vec3 = [-0.006, -0.02, 0.014];
export const LOOSE_THRU: Vec3 = [0.17, -0.34, 0.4];
export const LOOSE_EASE = 2.6;
/** A tap's blow has two ticks left to land in: it brakes by TAP_EASE over them, not RAKE_EASE, so as not to jump. */
export const TAP_EASE = 1.7;
/** Seconds of the linger and of the way back: with no charge, at a full one (150 to 180 ms of linger). */
export const LINGER = [0.07, 0.165];
export const RETURN = [0.24, 0.4];

/**
 * The hands (RAKE_HANDS' channels: the wrist's bend, the spread, the hook, the other hand's tension,
 * the strike's set): held at no charge and at a full one, at the strike, at the linger's end, raking.
 */
export const HAND_COIL = [-0.3, 0.95, 0.04, 1.1, 0.8];
export const HAND_FULL = [-0.42, 0.72, 0.26, 1.7, 0.9];
export const HAND_HIT = [0.1, 0.8, 0.08, 1.2, 1];
export const HAND_HELD = [0.2, 0.66, 0.12, 1.1, 0.98];
export const HAND_RAKE = [0.55, 0.2, 0.5, 0.9, 0.2];
/** Seconds from the linger's end to HAND_RAKE. */
export const RAKE_IN = 0.09;
/**
 * The claws tense one after the other while held: how far each closes (index to little, thumb), the
 * wave's rate (Hz) and each one's place in it (cycles, the little finger first).
 */
export const TENSE = [0.12, 0.13, 0.14, 0.15, 0.08];
export const TENSE_HZ = 0.83;
export const TENSE_AT = [0.62, 0.41, 0.22, 0, 0.8];
/** The wrist's own tremble, radians. */
export const WRIST_TREMBLE = 0.035;

// The third person: SWIPE's rows (../data.ts), the right side's.

/**
 * The body coiled, at no charge and at a full one: the hips and the chest turned away with the
 * striking shoulder hiked and drawn back, the hand high behind it, the other forepaw out at the prey.
 */
export const BODY_COIL = [
  -0.2, -0.14, -0.42, -0.16, 0.16, -0.1, 0, 0.34, -0.3, 0.34, 0.25, -0.1, 1, -2, 0.3, 1, 1, 1,
  -0.45, 0.7,
];
export const BODY_FULL = [
  -0.36, -0.24, -0.58, -0.22, 0.24, -0.2, 0, 0.42, -0.4, 0.35, 0.29, -0.12, 1, -2, 0.3, 1, 1, 1,
  -0.55, 0.7,
];
/** The strike, the whole side behind it; the slash carried past the midline; the weight coming back. */
export const BODY_HIT = [
  0.26, -0.06, 0.34, 0.02, -0.04, -0.12, 0, 0.16, 0.26, -0.08, 0.42, -0.6, 0, 0, 0, 1, 0.75, 1, 0.1,
  0.6,
];
export const BODY_THRU = [
  0.4, -0.22, 0.56, -0.12, -0.18, -0.14, 0, 0, 0.34, -0.3, -0.12, -0.72, 0, 0, 0, 1, 0.55, 0.5,
  0.55, 0,
];
export const BODY_LAND = [
  0.14, -0.18, 0.2, -0.12, -0.08, -0.06, 0, 0, 0.12, -0.1, -0.5, -0.4, 0, 0, 0, 0.7, 0.6, 0.2, 0.2,
  0,
];
/** Beside each row: how far the hips sink and go ahead, metres, and how much the head stays on the prey. */
export const FEET_COIL = [0.05, -0.03, 1];
export const FEET_FULL = [0.13, -0.08, 1];
export const FEET_HIT = [0.1, 0.02, 0.9];
export const FEET_THRU = [0.13, 0, 0.7];
export const FEET_LAND = [0.07, -0.02, 0.35];
/**
 * On the run (RUN_AT m/s, eased at RUN_RATE a second) the legs keep the gait's stride: the hips sink
 * and turn RUN_KEEP less. And how fast the braced hips go up or down at most, m/s.
 */
export const RUN_AT = 6;
export const RUN_RATE = 9;
export const RUN_KEEP = 0.7;
export const HIP_MOST = 1.1;
/** The head on the prey: how far the neck dips, and how far it nods and tilts of its own, radians. */
export const HEAD_LIFE = [0.18, 0.14, 0.14];
/** The knees as the sunk hips bend them: how much of the hips' turn they follow, and how far out they point. */
export const KNEES = [1, 0.3];
/**
 * How far in across the line from its hip to its ankle a knee may lean, metres: slowing from the first,
 * never past the second. The hips turn away over planted feet, and with the weight wandered onto the
 * other leg (the ready idle) the knee that follows them came in 4.7 cm.
 */
export const KNEE_IN = [0.004, 0.017];
/**
 * How far the striking elbow may bend off its upper arm's frame, radians: slowing from the first, never
 * past the second; the upper arm and the forearm roll about themselves for the rest. The arm goes from a
 * wandering guard to behind the head, and at some phases of it the elbow turned past square: it read as
 * bent backwards, the forearm wrung.
 */
export const WRUNG = [1.15, 1.42];
/** Seconds from the release of BODY_THRU, BODY_LAND and the end, at no charge and at a full one. */
export const THRU_AT = [0.12, 0.16];
export const LAND_AT = [0.24, 0.34];
export const BODY_END = [0.44, 0.66];
/**
 * The stride the bound stretched past the hip's range outlives it a little: through the blow and for
 * STRIDE_OUT seconds after BODY_END a thigh trails by TRAIL radians at most, slowing from TRAIL_FROM.
 */
export const TRAIL_FROM = 0.33;
export const TRAIL = 0.5;
export const STRIDE_OUT = 0.24;
/** What the left claws' side does otherwise: how much of each turn, and its hand's place, metres. */
export const LEFT_TURN = 0.9;
export const LEFT_HAND: Vec3 = [-0.02, -0.03, -0.03];
/**
 * The other arm through the wind-up (the user, 2026-12-22: "on replie le bras gauche et légère
 * bascule de buste"): from FOLD_FROM to FOLD_IN seconds held, a beat after the striking one, it folds
 * over the chest, FOLD_LEAST of the way there at once and the rest with the charge; at the release it
 * goes THROW_LAG after the blow starts, is thrown back by THROW_IN and comes home from THROW_BACK to
 * THROW_END (at no charge and at a full one), before the striking hand does.
 */
export const FOLD_FROM = 0.15;
export const FOLD_IN = 0.52;
export const FOLD_LEAST = 0.72;
export const THROW_LAG = 0.012;
export const THROW_IN = 0.13;
export const THROW_BACK = [0.13, 0.17];
export const THROW_END = [0.34, 0.5];
/** The third person's: gait/fists.ts armOf()'s lift, out, inward and bend, folded and thrown back. */
export const FOLD_ARM = [1.75, 0.35, 0.75, 1.6];
export const THROW_ARM = [-0.35, 1, 0.4, 0.6];
/** How far the folded arm works at the shoulder and the elbow while held, radians. */
export const FOLD_LIFE = [0.5, 0.3];
/** Its shoulder brought round with the one and thrown back with the other, radians. */
export const FOLD_SHOULDER = [0.2, -0.32];
/** The trunk's tilt, back then toward the striking side (radians, 10 degrees at a full charge), and over the blow. */
export const TILT = [0.1, 0.145];
export const TILT_HIT = [-0.13, -0.09];
/**
 * The own view's: its wrist folded (across the lower corner, near the body) and thrown back (out on its
 * side, ahead of the eye, up), its elbow's pole, its wrist's bend, how much less its claws spread and
 * how far each digit closes (index to little, thumb).
 */
export const FOLD_AT: Vec3 = [0.148, -0.086, 0.2];
export const FOLD_SKEW: Vec3 = [0.008, -0.008, 0.01];
export const THROW_AT: Vec3 = [0.35, -0.23, 0.2];
export const THROW_ON: Vec3 = [0.05, 0.05, -0.05];
export const FOLD_ELBOW: Vec3 = [1, -0.22, 0.05];
export const FOLD_WRIST = 0.2;
export const FOLD_CLOSE = 0.6;
export const FOLD_CURL = [0.14, 0.18, 0.2, 0.17, 0.1];
/** The body's tremble (radians at the chest, the clavicle and the wrist; metres at the hand) and sway. */
export const BODY_TREMBLE = [0.016, 0.03, 0.06, 0.013];
export const BODY_SWAY = [0.035, 0.05, 0.025];
