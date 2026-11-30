// Seraphfall's sculpture (docs/SERAPH.md): its flat colours and the sizes its families agree on.
// No texture: a vertex carries its colour (mesh.ts layer -1), so nothing is a 128 px tile.
import type { Vec3 } from '../mesh';

/** The radius every edge of a box a runner touches is rounded with: 0.41 of it is how far the round stands off the corner, under SKIN. */
export const ROUND = 0.3;

/** A feather a runner touches, its worn edge, and its shaft. */
export const PLUME: Vec3 = [0.6, 0.62, 0.72];
export const PLUME_EDGE: Vec3 = [0.85, 0.72, 0.45];
export const SHAFT: Vec3 = [0.8, 0.7, 0.5];
/** A feather nobody touches: ashen, charred toward its tip. Dark is what is not stood on. */
export const ASH: Vec3 = [0.58, 0.58, 0.68];
export const CHAR: Vec3 = [0.07, 0.05, 0.06];
/** Bone a runner touches, its hollows, and the far-off bones nobody reaches. */
export const BONE: Vec3 = [0.6, 0.55, 0.44];
export const MARROW: Vec3 = [0.36, 0.29, 0.22];
export const OLD: Vec3 = [0.56, 0.52, 0.46];
/** The chains' iron and its worn edge. */
export const IRON: Vec3 = [0.13, 0.13, 0.15];
export const RUST: Vec3 = [0.36, 0.26, 0.2];
/** The halo's gold. */
export const GOLD: Vec3 = [1, 0.72, 0.24];
export const PALE_GOLD: Vec3 = [1, 0.9, 0.6];
/** The sword's steel and its grip. */
export const STEEL: Vec3 = [0.6, 0.64, 0.7];
export const GRIP: Vec3 = [0.2, 0.1, 0.07];
/** The heart's vessel and its ichor. */
export const VESSEL: Vec3 = [0.3, 0.42, 0.46];
export const ICHOR: Vec3 = [0.3, 0.95, 1];
