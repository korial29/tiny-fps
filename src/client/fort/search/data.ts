// The numbers of the watchtowers' searchlights as they are drawn (docs/INFILTRATION.md "The
// watchtowers"). Where a pool is and how wide are the rules' (shared/infiltration/pools.ts): nothing
// here moves its edge.
import type { Vec3 } from '../../mesh';

/** The fort's searchlights at most: the shader's loops are bounded by it, and each takes one of MAX_SHADOWS. */
export const BEAMS = 3;

/** The light on what a beam meets, warm white, linear. */
export const POOL_LIGHT: Vec3 = [1.8, 1.68, 1.37];
/** The least share of it a surface facing the lamp takes, whatever the angle: the floor under a far lamp is seen edge-on. */
export const POOL_FLAT = 0.8;
/** Metres either side of the rule's edge the light falls off over: a line to read, half lit on the edge itself. */
export const POOL_EDGE = 0.05;
/** The brighter ring inside the edge: metres wide, how much more light. */
export const POOL_RING = { w: 0.45, k: 0.55 };

/** The beam in the air: its colour, how thick the air is, the most it adds to what is behind it (a guard still shows). */
export const BEAM_COLOR: Vec3 = [1, 0.94, 0.78];
export const BEAM_AIR = 5;
export const BEAM_MOST = 0.5;
/** The beam's radius at the lens, metres: it leaves the whole glass, and is the rule's cone on the floor. */
export const BEAM_LENS = 0.45;
/** Points of a beam looked at along a pixel's ray. */
export const BEAM_STEPS = 6;

/** The glow of the lens seen from the front: its radius, metres, how that grows a metre of distance, its strength; and, while the feet, `eye` metres under the eye, are in the pool, the dazzle over it: the rule judges the feet. */
export const LENS = { r: 0.55, grow: 0.022, glow: 1, dazzle: 2.4, eye: 1.6 };

/** The shadow map of a beam (one a lamp in view): metres round the pool it covers, how far past it. The near end is the rule's, the lamp's rim (LAMP_R). */
export const MAP_ROUND = 0.4;
export const MAP_PAST = 1.3;
/** The depth's slack in it, of 1. */
export const MAP_BIAS = 0.00004;

/** The glass once the lamp is out. */
export const GLASS_OUT: Vec3 = [0.035, 0.04, 0.045];
