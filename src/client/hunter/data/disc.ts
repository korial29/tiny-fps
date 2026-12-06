// The Hunter's flying disc as numbers (disc.ts builds and plays it).
import type { Vec3 } from '../../mesh';

/** The thrown disc and the disc in hand, times the hip's (the user, 2026-11-23: bigger). */
export const DISC_SCALE = 1.5;

export const COLLAR_TRIANGLES = 8;

/**
 * The disc taken off the armour (the user, 2026-11-30: the hand takes it at his hip, the arm comes
 * up, and only then it unfolds): the hand goes down to the hip until `grab` seconds, where the
 * disc leaves the belt for the hand, and is up at the hold at `up`.
 */
export const DISC_DRAW = { grab: 0.12, up: 0.4 };

/** Where the own hand is at the hip from its hold, in camera space (right, up, ahead), metres. */
export const DISC_HIP: Vec3 = [-0.02, -0.38, -0.22];
/**
 * The blades unfolding once the disc is up (the user, 2026-11-30: quickly, with a slicing sound;
 * then a little slower, and after the arm has come up; SOUND.HUNTER_DISC_OPEN timed on it):
 * folded until `at` seconds, then out in `over` seconds.
 */
export const DISC_OPEN = { at: DISC_DRAW.up, over: 0.24 };

/**
 * The disc's hub from the hand's grip (gun.ts grip()), metres: forward along the fingers, and down
 * under the palm (against gun.ts axes()' right, the back of the hand).
 */
export const DISC_HOLD: readonly [number, number] = [-0.005, 0.022];
/** The own hand holding the disc, moved from the gun's place in camera space (right, up, ahead), metres. */
export const DISC_RAISE: Vec3 = [-0.03, 0.06, 0.06];
/** The own hand holding the disc: how far its fingers lean ahead of straight up (a slope). */
export const DISC_TILT = 2;
/** The fingers on the disc fanned out this many times an open hand's (the user, 2026-11-23). */
export const DISC_SPREAD = 5.5;
/** How far the fingers bend over the disc's edge in all, radians, over their three joints (the user, 2026-11-23). */
export const DISC_HOOK = 1.4;
/** How far the fingers close over the disc (hand()'s curl): little, long over its hub (the user, 2026-11-23). */
export const DISC_CURL = 0.05;
