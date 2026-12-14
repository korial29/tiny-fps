// The Hunter's harpoon in a runner's hands as numbers (harpoon.ts poses it): metres and radians.
import type { Vec3 } from '../../mesh';

// The Hunter's harpoon in both hands (the user, 2026-11-30: a two-handed weapon is held and moves
// as the marine's long gun, not as a pistol at the end of one arm). The hold is found on his own
// bones (hunterPose()), which are longer and wider than the runner's that carry them.

/**
 * The harpoon at the ready: its grip from the chest joint (to his right, up, ahead, metres) by the
 * right hip, and the way it points, across the body and down.
 */
export const PORT = { grip: [0.2, -0.3, 0.1] as Vec3, way: [-0.55, -0.25, 0.8] as Vec3 };
/** Aimed: its grip from the eye, and it points at the shot. */
export const LEVEL: Vec3 = [0.16, -0.3, 0.2];
/**
 * The left palm's middle on its body: how far ahead of the grip and over the grip's line (metres),
 * at the ready and aimed. Where the hold had it on average until 2026-12-14, when it slid by 2 to
 * 5 cm in the hand as he moved.
 */
export const FORE = [0.333, 0.029];
export const FORE_AIMED = [0.347, 0.06];
/** The palm's middle from the wrist (metres). */
export const PALM = 0.12;
/** How far the left shoulder goes forward to it (radians). */
export const FORTH = 0.1;
/** How far each upper arm is rolled about itself from a run's, left and right, so that no wrist is wrung (radians). */
export const ROLL = [-0.5, -0.15];
/** How far the chest turns to the right behind it, the left shoulder toward its front (radians). */
export const BLADED = 0.35;
/**
 * It moves with him. Standing, its point wanders on two slow waves (hertz, radians: to the side,
 * up). Running, it swings to the side with the stride and the grip pumps ahead and back (radians,
 * metres); in a sprint its point drops (radians).
 */
export const SWAY = { idle: [0.11, 0.06, 0.17, 0.04], run: [0.14, 0.05], sprint: 0.3 };
/** Seconds it takes to come up to aim as he fires (a heavy thing in both hands, not there in a frame), and to go back down. */
export const RAISE = 0.12;
export const LOWER = 0.3;
/** Per second: how fast its sway takes up his speed, and how fast it finds the stride's beat again once the feet have changed. */
export const PACE_RATE = 8;
export const STRIDE_BACK = 6;
/** Strides a second, more than any run's: a faster step of the phase is the gait starting on the other foot. */
export const STRIDE_MOST = 6;
/** Seconds without being held after which the hold starts afresh. */
export const STALE = 0.25;
