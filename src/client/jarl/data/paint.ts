// The Jarl's colours (linear, as skin/head.ts palette()): the Krigare's olive hide, dark iron, bronze and leather
// (hunter/constants.ts), his own bone, fur and dried-blood red.
import type { Vec3 } from '../../mesh';

/** His hide: one olive, darker in the hollows (AO). */
export const HIDE: Vec3 = [0.4, 0.365, 0.225];
/** The round spots of his kind, thick on the flanks, the back and the limbs. */
export const SPOT: Vec3 = [0.12, 0.15, 0.075];
/** Healed cuts: paler and pinker than the hide. */
export const SCAR: Vec3 = [0.56, 0.4, 0.31];
export const IRON: Vec3 = [0.15, 0.165, 0.175];
export const EDGE: Vec3 = [0.5, 0.53, 0.54];
export const BRONZE: Vec3 = [0.5, 0.3, 0.14];
export const LEATHER: Vec3 = [0.1, 0.066, 0.045];
export const STRAP: Vec3 = [0.05, 0.042, 0.036];
export const BONE: Vec3 = [0.66, 0.59, 0.45];
export const BONE_DARK: Vec3 = [0.3, 0.23, 0.15];
export const SOCKET: Vec3 = [0.022, 0.017, 0.014];
export const FUR: Vec3 = [0.085, 0.062, 0.046];
export const FUR_TIP: Vec3 = [0.36, 0.28, 0.19];
export const BLOOD: Vec3 = [0.3, 0.035, 0.025];
/** How far the field is looked at out of the skin for the dark of a hollow, and how dark one gets. */
export const AO = { out: 0.07, dark: 0.52 };
