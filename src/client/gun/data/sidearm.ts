// The alien sidearm's numbers (sidearm.ts builds it from them): its marks, the Hunter's screen
// face, its sides round and its hull's strip; its upper body's are in plasma/data.ts.
import type { Vec3 } from '../../mesh';

/**
 * The back of the body and the muzzle, the tip of the nose, in model space (the tail and the front of
 * the emitter): the line through them is the gun's long axis, the way it points and the way the
 * beam leaves. The grip's tilt: its lower end goes back by TILT[0] for each TILT[1] down.
 */
export const REAR: Vec3 = [0, 0.095, 0.06];
export const MUZZLE: Vec3 = [0, 0.075, -0.21];
/**
 * The Hunter's pistol's muzzle (pistol.ts): its barrel raised level with the screen on its back
 * (the user, 2026-11-28), as far forward. Its shots are seen to leave there.
 */
export const HUNTER_MUZZLE: Vec3 = [0, 0.105, -0.21];
export const TILT_RAKE = 0.4;
export const TILT = [Math.sin(TILT_RAKE), Math.cos(TILT_RAKE)];

/**
 * The Hunter's pistol's back (pistol.ts): its screen's face through BACK, facing BACK_N
 * (sidearm.ts), back and up toward the player, where readout() draws his signs.
 */
export const BACK: Vec3 = [0, 0.125, 0.04];
/**
 * The plasma pistol's screen (plasma/body.ts), near black and matte (lit, layer -1), so the sky's
 * reflection never whitens it under the digits: [r, g, layer, b].
 */
export const GLOSS = [0.012, 0.014, -1, 0.024];
/** Sides round the body and the hull, and round the small tubes (the emitter), far and near. */
export const SIDES_FAR = 8;
export const SMALL_FAR = 5;
export const SIDES_NEAR = 12;
export const SMALL_NEAR = 8;
/** Near, the hull's sides round. */
export const HULL_SIDES_NEAR = 10;
/** The light strips' step along, far and near. */
export const STEP_FAR = 0.045;
export const STEP_NEAR = 0.025;
/**
 * The hull's strip along its curve, narrowing to its tips with it: the line shows,
 * the slim dark crescent stays discreet (the user, 2026-12-06).
 */
export const HULL_FROM = -0.044;
export const HULL_TO = 0.205;
export const HULL_AT = 0.2;
export const HULL_WIDE = 0.0052;
export const HULL_THIN = 0.0022;
export const HULL_TAPER = 0.008;
