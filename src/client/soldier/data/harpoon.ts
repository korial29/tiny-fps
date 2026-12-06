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
/** The left hand on its body: how far ahead of the grip and under its axis, and the palm's middle from the wrist (metres). */
export const FORE = [0.42, -0.07, 0.12];
/** How far the chest turns to the right behind it, the left shoulder toward its front (radians). */
export const BLADED = 0.35;
/**
 * It moves with him. Standing, its point wanders on two slow waves (hertz, radians: to the side,
 * up). Running, it swings to the side with the stride and the grip pumps ahead and back (radians,
 * metres); in a sprint its point drops (radians).
 */
export const SWAY = { idle: [0.11, 0.06, 0.17, 0.04], run: [0.14, 0.05], sprint: 0.3 };
