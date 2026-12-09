// The vault over a low obstacle (MODE.VAULT; the user, 2026-12-08: Mirror's Edge's speed vault):
// the right hand planted on the top takes the weight, the pelvis turns and rolls over it, and both
// legs pass together to its left, knees a little bent, in a sideways arc over the top; then they
// swing back under the body, the left foot lands first and the run goes on (gait/vault.ts plays it).
// The clips are keyed on the vault's way through, not on time, as its speed varies: 0 a run-up
// before the face (VAULT_U), 1 the hand on the top, 2 the body clear of the far face, 3 the feet
// on the floor beyond (by the fall's height), then seconds after it (U_AFTER a second).
// VAULT_BODY's rows are the jump's (data.ts LEAP_W): drop of the pelvis, lean forward, lean to the
// left, hip and knee flexion of the left then the right leg, shoulder and elbow flexion of the left
// then the right arm, both arms out, the pelvis forward and to the right, then the weights of the
// legs, the trunk and the arms. VAULT_SIDE's are the sideways part (radians): the pelvis's roll
// (negative: its right side down, the legs out to the left), its turn to the left, the share of
// both that the chest takes back (it leans over the arm, the shoulders kept to the way), and the
// left arm out for balance. The hips lead, then the chest, the arms; each overshoots and settles.
import { EASE } from './clip';
import type { Clip } from './clip';

const { SMOOTH, OUT } = EASE;

/**
 * Where the way's marks are, metres of the centre past the obstacle's near face: the run-up's
 * start, the hand's plant; then past its far face, the body clear of it.
 */
export const VAULT_U = [-1.2, -0.45, 0.4];
/** Clip units a second after the touchdown (3): the landing's absorb and the run let go. */
export const U_AFTER = 3;
/** Clip units a second the clip catches up to the touchdown with, the vault over before it. */
export const U_CATCH = 4.5;
/**
 * Onto a deep top: metres past its near face where the legs are over it (2), and the clip units
 * over which the body stands up on it (its sink and the hips' hold go) as the legs come under it.
 */
export const DEEP_RUN = 0.85;
export const SINK_GO = [1.2, 2.5];
/** Onto a deep top: the clip units over which the feet are let down onto it. */
export const STAND = [1.8, 2.5];

export const VAULT_BODY: Clip = {
  at: [0, 0.4, 0.75, 1.2, 1.7, 2.2, 2.6, 3, 3.3, 3.75],
  keys: [
    [0, 0.3, 0, 0.9, 1.2, 0.2, 0.6, 0.6, 0.8, 0.6, 0.8, 0.1, 0, 0, 0, 0, 0],
    [-0.05, 0.6, 0, 1.5, 1.75, 0.6, 1.2, 0.5, 0.7, 1.0, 0.3, 0.15, 0.04, 0, 1, 1, 1],
    [-0.1, 0.9, 0, 1.25, 0.9, 1.25, 1.1, 0.4, 0.9, 1.1, 0.1, 0.25, 0.05, 0, 1, 1, 1],
    [-0.1, 0.7, 0, 1.05, 0.4, 1.1, 0.5, 0.3, 0.9, 1.0, 0.05, 0.3, 0.03, 0, 1, 1, 1],
    [-0.05, 0.55, 0, 0.75, 0.35, 0.85, 0.55, 0.5, 0.8, 0.6, 0.3, 0.3, 0, 0, 1, 1, 1],
    [0, 0.25, 0, 0.35, 0.15, 0.5, 0.75, 0.45, 0.8, 0.35, 0.7, 0.2, 0, 0, 1, 1, 1],
    [0, 0.2, 0, 0.25, 0.1, 0.45, 0.95, 0.4, 0.8, 0.4, 0.8, 0.2, 0, 0, 1, 1, 1],
    [-0.15, 0.35, 0, 0.45, 0.6, 0.55, 1.1, 0.3, 0.9, 0.5, 0.9, 0.15, 0, 0, 1, 1, 1],
    [-0.06, 0.3, 0, 0.6, 0.9, 0.3, 0.7, 0.4, 0.9, 0.4, 0.9, 0.1, 0, 0, 0.6, 0.6, 0.6],
    [0, 0.25, 0, 0.6, 0.9, 0.3, 0.6, 0.3, 0.9, 0.3, 0.9, 0.1, 0, 0, 0, 0, 0],
  ],
  ease: [0, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH, OUT, SMOOTH],
  // The trunk a beat after the hips, the arms another after it (clip units).
  lag: [0, 0.05, 0.05, 0, 0, 0, 0, 0.1, 0.12, 0.1, 0.12, 0.1, 0, 0, 0, 0, 0],
};

export const VAULT_SIDE: Clip = {
  at: [0, 0.4, 0.75, 1.2, 1.7, 2.2, 2.7, 3, 3.4],
  keys: [
    [0, 0, 0, 0],
    [-0.55, 0.18, 0.3, 0.35],
    [-1.0, 0.35, 0.4, 0.7],
    [-1.3, 0.45, 0.4, 0.9],
    [-1.1, 0.25, 0.4, 0.7],
    [-0.45, 0, 0.3, 0.3],
    [0.07, -0.05, 0.1, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  ease: [0, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH],
  lag: [0, 0, 0.08, 0.12],
};

/**
 * The right hand on the top: clip units from which it reaches for it, is on it, leaves it, is
 * back to the pose. Then where it goes: metres in from the near face (half the top at most), to
 * the right of the way, and the wrist over the top (the palm flat on it).
 */
export const GRIP = [0.1, 1, 1.5, 1.9];
export const GRIP_AT = [0.12, 0.16, 0.04];
/**
 * The planted hand rolls onto its fingers as the body passes over it (gait/vault.ts planted()):
 * about the pads this far along the fingers from the wrist (metres), found in this many rounds.
 */
export const PAD = 0.13;
export const PLANT_ROUNDS = 3;
/** The first person's hand: the clip units over which it comes up into the view for the top. */
export const VIEW_GRIP = [0.05, 0.4];

/**
 * The hips over the top: clip units from which they go from the run's height to it, are there,
 * leave it, are back to the pose; and how high over the top they go (the legs out to the side).
 */
export const HIP = [0, 0.6, 1.9, 2.6];
export const HIP_OVER = 0.3;
/** Radians the feet are drawn up over the top (no toe down into it). */
export const FLEX = 0.5;

/**
 * No leg into the obstacle: metres the legs' axis stands off its top (a limb's radius), and how
 * far before a face the lift comes in (eased, so that it is whole as the leg reaches the face).
 */
export const LEG_SKIN = 0.08;
export const LEG_AHEAD = 0.3;
/** How fast (m/s) the body comes down once the legs no longer need it up (no drop in a frame). */
export const LIFT_FALL = 3;

/**
 * The first-person look through the vault's first ticks, the hands going onto the top
 * (play/effects.ts): radians it dips and metres the eye goes down over the sink, eased in and out.
 */
export const EYE_DIP = 0.42;
export const EYE_DROP = 0.12;
export const EYE_TICKS = 16;
/** Radians the first-person view leans right with the body over its arm, eased as the dip. */
export const EYE_LEAN = 0.08;
/** How fast (1/s) the look eases into the dip and out of it. */
export const EYE_RATE = 18;
/**
 * The first person's hands on the top (body/pose-hands.ts), metres in the view: how far ahead
 * of the eye they are drawn, and how low they go at most (out of the view's bottom).
 */
export const VIEW_NEAR = 0.42;
export const VIEW_LOW = -0.5;
/** Metres in the view the first-person hand keeps at least to the right of the middle. */
export const VIEW_APART = 0.12;
