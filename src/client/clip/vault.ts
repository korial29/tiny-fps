// The vault over a low obstacle (MODE.VAULT; the user, 2026-12-08: Mirror's Edge's), both hands on
// its top and the knees tucked between them as the body goes over (gait/vault.ts plays it).
// The clip is keyed on the vault's way through, not on time, as its speed varies: 0 a run-up
// before the face (VAULT_U), 1 the hands on the top, 2 the body clear of the far face, 3 the feet
// on the floor beyond (by the fall's height), then seconds after it (U_AFTER a second). Rows as the
// jump's (data.ts LEAP_W): drop of the pelvis, lean forward, lean to the left, hip and knee flexion
// of the left then the right leg, shoulder and elbow flexion of the left then the right arm, both
// arms out, the pelvis forward and to the right, then the weights of the legs, the trunk and the
// arms. The right foot pushes off, the left knee leads; the hips lead, then the chest, the arms.
import { EASE } from './clip';
import type { Clip } from './clip';

const { SMOOTH, OUT } = EASE;

/**
 * Where the way's marks are, metres of the centre past the obstacle's near face: the run-up's
 * start, the hands' plant; then past its far face, the body clear of it.
 */
export const VAULT_U = [-1.2, -0.45, 0.4];
/** Clip units a second after the touchdown (3): the landing's absorb and the run let go. */
export const U_AFTER = 3;

export const VAULT_BODY: Clip = {
  at: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.3, 3.75],
  keys: [
    [0, 0.3, 0, 0.9, 1.2, 0.2, 0.6, 0.6, 0.8, 0.6, 0.8, 0.1, 0, 0, 0, 0, 0],
    [-0.05, 0.55, 0, 1.45, 1.75, -0.15, 0.35, 1.25, 0.35, 1.3, 0.35, 0.12, 0.04, 0, 1, 1, 1],
    [-0.15, 1.35, 0, 1.75, 2.15, 1.25, 1.9, 0.95, 0.2, 0.95, 0.2, 0.15, 0.06, 0, 1, 1, 1],
    [-0.12, 1.35, 0, 2.1, 2.45, 2.05, 2.5, 0.45, 0.15, 0.45, 0.15, 0.12, 0.04, 0, 1, 1, 1],
    [-0.04, 0.3, 0, 0.6, 0.55, 1.0, 1.3, -0.2, 0.5, -0.2, 0.5, 0.4, 0, 0, 1, 1, 1],
    [0, 0.2, 0, 0.35, 0.3, 0.55, 0.8, 0.55, 0.75, 0.2, 0.7, 0.4, 0, 0, 1, 1, 1],
    [-0.06, 0.25, 0, 0.75, 0.55, 0.45, 0.95, 0.35, 0.9, 0.3, 0.9, 0.2, 0, 0, 1, 1, 1],
    [-0.14, 0.35, 0, 0.95, 1.05, 0.55, 1.15, 0.3, 1.0, 0.45, 1.0, 0.15, 0, 0, 0.7, 0.7, 0.7],
    [0, 0.25, 0, 0.6, 0.9, 0.3, 0.6, 0.3, 0.9, 0.3, 0.9, 0.1, 0, 0, 0, 0, 0],
  ],
  ease: [0, SMOOTH, OUT, SMOOTH, SMOOTH, SMOOTH, SMOOTH, OUT, SMOOTH],
  // The trunk a beat after the hips, the arms another after it (clip units).
  lag: [0, 0.03, 0.03, 0, 0, 0, 0, 0.1, 0.12, 0.1, 0.12, 0.1, 0, 0, 0, 0, 0],
};

/**
 * The hands on the top: clip units from which they reach for it, are on it, leave it, are back
 * to the pose. Then where they go: metres in from the near face (half the top at most), apart to
 * each side of the way, and the wrist over the top (the palm flat on it).
 */
export const GRIP = [0.3, 0.75, 1.5, 1.85];
export const GRIP_AT = [0.12, 0.2, 0.04];

/**
 * The hips over the top: clip units from which they are drawn to it, are there, leave it, are
 * back to the pose; and how high over the top they go (the knees tucked under them).
 */
export const HIP = [0.6, 1.1, 1.9, 2.5];
export const HIP_OVER = 0.25;
/** Radians the feet are drawn up over the top (no toe down into it). */
export const FLEX = 0.9;
/** Metres past the near face over which the legs' skin comes in (no pop as a knee crosses it). */
export const LEG_RAMP = 0.2;

/** Metres the skin stands off the legs' joints over the top: the shins', the feet's, the toes'. */
export const LEG_SKIN = [0.06, 0.06, 0.03];

/**
 * The first-person look through the vault's first ticks, the hands going onto the top
 * (play/effects.ts): radians it dips and metres the eye goes down over the sink, eased in and out.
 */
export const EYE_DIP = 0.35;
export const EYE_DROP = 0.12;
export const EYE_TICKS = 12;
/** How fast (1/s) the look eases into the dip and out of it. */
export const EYE_RATE = 18;
/**
 * The first person's hands on the top (body/pose-hands.ts), metres in the view: how far ahead
 * of the eye they are drawn, and how low they go at most (out of the view's bottom).
 */
export const VIEW_NEAR = 0.42;
export const VIEW_LOW = -0.5;
/** Metres in the view each first-person hand keeps at least to its side of the middle. */
export const VIEW_APART = 0.14;
