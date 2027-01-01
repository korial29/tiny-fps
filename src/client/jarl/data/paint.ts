// The Jarl's colours (linear, as skin/head.ts palette()): the Krigare's olive hide, forged steel and bronze
// (hunter/constants.ts), his own bone and dried-blood red.
import { SHINE } from '../../mesh';
import type { Vec3 } from '../../mesh';

/** His hide: one olive, darker in the hollows (AO). */
export const HIDE: Vec3 = [0.4, 0.365, 0.225];
/** The round spots of his kind, thick on the flanks, the back and the limbs. */
export const SPOT: Vec3 = [0.12, 0.15, 0.075];
/** Healed cuts: paler and pinker than the hide. */
export const SCAR: Vec3 = [0.56, 0.4, 0.31];
/** His armour (the user, 2027-01-01: "more technological, armour in metal"): dark forged steel, its worn edge, the shade under a plate. */
export const IRON: Vec3 = [0.17, 0.18, 0.205];
/** The layer of that steel (mesh.ts): its highlight and the sky in it. */
export const METAL = SHINE;
export const EDGE: Vec3 = [0.46, 0.49, 0.52];
export const DARK: Vec3 = [0.03, 0.031, 0.036];
/** His mask's: the steel of its bones, worn light; of its calm plates; its hollows. */
export const SKULL_BONE: Vec3 = [0.72, 0.725, 0.72];
export const SKULL_PLATE: Vec3 = [0.3, 0.31, 0.33];
export const SKULL_DEEP: Vec3 = [0.008, 0.008, 0.01];
/** The mask's teeth and their necks: clean ivory (the user, 2027-01-01: white teeth), lit as a skin is, never glowing. */
export const IVORY: Vec3 = [1.36, 1.34, 1.26];
export const NECK: Vec3 = [0.55, 0.5, 0.41];
/** The metal of the collars, the rings and the clamps: the Krigare's bronze, gone dark. */
export const BRONZE: Vec3 = [0.4, 0.235, 0.11];
/** The ribbed suit under the plates, its ribs; the cables. */
export const SUIT: Vec3 = [0.05, 0.05, 0.056];
export const RIB: Vec3 = [0.085, 0.085, 0.093];
/** His dreadlocks. */
export const LEATHER: Vec3 = [0.1, 0.066, 0.045];
export const STRAP: Vec3 = [0.05, 0.042, 0.036];
export const BONE: Vec3 = [0.66, 0.59, 0.45];
export const BONE_DARK: Vec3 = [0.3, 0.23, 0.15];
export const SOCKET: Vec3 = [0.022, 0.017, 0.014];
export const BLOOD: Vec3 = [0.3, 0.035, 0.025];
/** How far the field is looked at out of the skin for the dark of a hollow, and how dark one gets. */
export const AO = { out: 0.07, dark: 0.52 };
