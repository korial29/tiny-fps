// The ninja's throws as numbers (throw.ts plays them): camera space (right, up, forward from the
// eye, m) and seconds.
import type { Vec3 } from '../../mesh';
import { AT, PACE } from '../motion';
import type { Motion } from '../motion';
import { THROWN } from '../wind';

/**
 * The others' view of the shuriken's flat backhand flick, from the eye along the look: bigger than
 * the own, as it reads at a distance: drawn in before the left of the chest, the back of the hand
 * forward, held there a moment; flicked out to the right.
 */
export const SEEN_SHURIKEN: Motion = {
  keys: [
    [0, [0.16, -0.32, 0.3], [0.6, -1, 0]],
    [0.055, [0.03, -0.26, 0.3], [0.6, -1, 0], undefined, PACE.IN],
    [0.11, [-0.1, -0.2, 0.28], [0.6, -1, 0], undefined, PACE.OUT],
    [0.135, [-0.11, -0.19, 0.27], [0.6, -1, 0]],
    [AT.SHURIKEN, [0.12, -0.16, 0.46], [1, -0.6, 0], undefined, PACE.IN],
    [0.25, [0.3, -0.2, 0.4], [1, -0.6, -0.3], undefined, PACE.OUT],
    [0.32, [0.31, -0.23, 0.37], [1, -0.6, -0.3]],
  ],
  in: 0.03,
  out: [0.32, 0.68],
  release: AT.SHURIKEN,
  fade: 0.03,
};

/** How far the elbow keeps to its pole under a hand round a ball. */
export const BENT = 0.5;
/** How far ahead of the head's joint the others' eye is taken to be (m). */
export const AHEAD = 0.08;

/** How far the wrist trails the hand, seconds. */
export const LAG = 0.012;

/** Seconds a wind-up dropped before its release takes to go back to the hold. */
export const DROP = 0.2;

/** The left hand while a throwing weapon is in the right: hanging loose before the belly (right, up, forward from the eye). */
export const FREE: Vec3 = [-0.08, -0.62, 0.2];
/** How it draws back and out to the left through a throw, the shoulders turning with the right arm. */
export const COUNTER: Vec3 = [-0.12, 0.08, -0.1];

/** A leg paced IN: x² (a + b x); OUT: 1 - (1 - x)^e. */
export const PACED_IN = [0.6, 0.4];
export const PACED_OUT = 2.4;
/** The way back to the hold's power on its time: out of the pause a little quicker than it lands. */
export const HOMING = 0.8;
/** Seconds the weapon stays gone past the start back, when the hand takes no next one. */
export const GONE = 0.04;
/** The left hand's counter: its start after the click and past the release, and how much earlier and later than the right it comes back. */
export const COUNTERING_START = 0.02;
export const COUNTERING_BACK = [-0.03, 0.05];
/** Under this weight, an arm is not posed. */
export const UNTAKEN = 0.002;
/** The loose left elbow's way (right, up, forward). */
export const FREE_ELBOW: Vec3 = [-0.6, -1, -0.2];

/** The handle's way when a key leaves it out (camera space). */
export const GRIP: Vec3 = [0, Math.SQRT1_2, Math.SQRT1_2];

/** A released throw whose wind-up was never seen (a late snapshot) is drawn from its release. */
export const LATE = 0.25;

/**
 * How much further back the cocked hand is drawn at a full charge of a bomb's throw (the user,
 * 2026-12-10: the arm draws back as the charge grows), by THROWN: the overhand bomb's up and back,
 * the underhand smoke bomb's down and back; the own view's, then the others' (bigger, as their
 * motions are). Right, up, forward from the eye, m.
 */
export const DRAWN_OWN: Readonly<Record<number, Vec3>> = {
  [THROWN.BOMB]: [0.05, 0.06, -0.09],
  [THROWN.SMOKE]: [0.03, -0.06, -0.1],
};
export const DRAWN_SEEN: Readonly<Record<number, Vec3>> = {
  [THROWN.BOMB]: [0.05, 0.08, -0.2],
  [THROWN.SMOKE]: [0.02, -0.05, -0.18],
};
