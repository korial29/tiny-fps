// The own hands on the katana, the Hunter's blades, the flak shotgun's fore-end and the battery's
// slap as numbers (weapons.ts poses them): metres in the camera's space (right, up, forward).
import type { Vec3 } from '../../mesh';

/** The Hunter's right wrist leads his blades by this much from the cut's hold. */
export const BLADES_LEAD: Vec3 = [0.1, 0.12, -0.14];
/** Its elbow, wide so the two blades cross into view. */
export const BLADES_POLE: Vec3 = [1, -0.8, 0.25];
/** The share of his blades' length, from their root, that is put on the foe's in a saber lock. */
export const BLADES_MEET = 0.6;
/** The katana's elbows: out (mirrored), down and back. */
export const SWORD_POLE_X = 0.5;
export const SWORD_POLE_Y = -1;
export const SWORD_POLE_Z = -0.35;
/**
 * The slap (the user, 2026-11-09: the hand flat, the palm striking the battery): the palm's middle
 * this far along the fingers from the wrist, its skin this far off it; the wrist bent half the way
 * to the fingers square to the battery; the hand set again from the forearm this many times.
 */
export const SLAP_PALM = 0.05;
export const SLAP_SKIN = 0.012;
export const SLAP_BEND = 0.5;
export const SLAP_PASSES = 3;
