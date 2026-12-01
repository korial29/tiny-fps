// Seraphfall's two landmarks in the sky (docs/SERAPH.md "Sky and atmosphere"): where they stand in
// the world, for the shader that paints them (glsl.ts) and the scenery that points at them (the
// chains rise toward the Gate). No DOM, no GLSL.
import { MID } from '../../shared/seraph/constants';
import { FRAME } from '../../shared/seraph/frame';

/**
 * The Gate: the round opening in the cloud ceiling over the seraph's heart, a ring of light.
 * Its centre (x, y, z), metres, and the radius of the ring. It lies flat (its axis is y).
 */
export const GATE = { at: [FRAME.chest, 400, MID], r: 130 };

/**
 * The Maw: the whirlpool of fire under the heart. Its centre and the radius its arms are scaled
 * by: the white core is a seventh of it, the arms reach three times as far.
 */
export const MAW = { at: [FRAME.chest, -300, MID], r: 150 };
