// Seraphfall's sculpture (docs/SERAPH.md): its flat colours and the sizes its families agree on.
// A vertex carries its colour; what it is made of is its layer (matter.ts), and the shader adds the
// material's detail (glsl.ts): nothing is a 128 px tile.
import type { Vec3 } from '../mesh';

/** The radius every edge of a box a runner touches is rounded with: 0.41 of it is how far the round stands off the corner, under SKIN. */
export const ROUND = 0.3;

/** A feather a runner touches, its worn edge, and its shaft. */
export const PLUME: Vec3 = [0.68, 0.71, 0.82];
export const PLUME_EDGE: Vec3 = [0.85, 0.72, 0.45];
export const SHAFT: Vec3 = [0.8, 0.7, 0.5];
/** A feather nobody touches: white-blue, scorched warm toward its tip (the sky behind it is dark). */
export const ASH: Vec3 = [0.7, 0.73, 0.85];
export const CHAR: Vec3 = [0.3, 0.17, 0.12];
/** Bone a runner touches, its hollows, and the far-off bones nobody reaches. */
export const BONE: Vec3 = [0.7, 0.66, 0.56];
export const MARROW: Vec3 = [0.48, 0.34, 0.24];
export const OLD: Vec3 = [0.72, 0.68, 0.6];
/** The chains' iron and its worn edge. */
export const IRON: Vec3 = [0.2, 0.2, 0.23];
export const RUST: Vec3 = [0.5, 0.36, 0.24];
/** The halo's gold. */
export const GOLD: Vec3 = [0.8, 0.54, 0.15];
export const PALE_GOLD: Vec3 = [0.9, 0.74, 0.38];
/** The sword's steel and its grip. */
export const STEEL: Vec3 = [0.72, 0.76, 0.84];
export const GRIP: Vec3 = [0.2, 0.1, 0.07];
/** The heart's muscle and its ichor. */
export const VESSEL: Vec3 = [0.36, 0.1, 0.11];
export const ICHOR: Vec3 = [0.3, 0.95, 1];
