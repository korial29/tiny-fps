// The Hunter's pistol's numbers (pistol.ts builds it from them): its colours, the slide's and the
// frame's sizes, and the measures of its marks. Plain scalars, which the minifier puts back in
// place (docs/REFACTOR.md); the hulls' station tables stay with the builder.
import type { Vec3 } from '../../mesh';
import { HUNTER_MUZZLE as MUZZLE } from './sidearm';

/** Worn bronze, its darker rims, the barrel's graphite, bone paint, the screen's black glass. */
export const BRONZE: Vec3 = [0.34, 0.25, 0.15];
export const RIM: Vec3 = [0.21, 0.155, 0.1];
export const GRAPHITE: Vec3 = [0.12, 0.115, 0.1];
export const BONE: Vec3 = [0.68, 0.6, 0.44];
/** Dark leather, the strips wound round the grip. */
export const LEATHER: Vec3 = [0.13, 0.085, 0.05];
export const GLASS: Vec3 = [0.02, 0.016, 0.014];
/** A groove's shadowed floor, and the lit lip under it. */
export const GROOVE: Vec3 = [0.07, 0.05, 0.03];
export const LIP: Vec3 = [0.46, 0.35, 0.22];
/** The glow: an ember, as his cannon's and his wrist computer's lights, and how bright. */
export const EMBER: Vec3 = [1, 0.22, 0.06];
export const EMBER_GLOW = 1.3;

/** Half the screen's window across and up the back face, and its middle up the face from BACK. */
export const WINDOW = [0.036, 0.017, -0.021];

/**
 * The facets of a section's rounded corner, far and near (the user, 2026-11-26: no polygons
 * showing), and the radius under which a corner is round enough in half as many.
 */
export const CORNER_FAR = 2;
export const CORNER_NEAR = 3;
export const SMALL_CORNER = 0.008;

/** The slide round the bore's axis (MUZZLE's height): its foot, its top and its half width. */
export const SL = MUZZLE[1] - 0.023;
export const SH = MUZZLE[1] + 0.027;
export const SW = 0.026;
/** The frame under the slide: its foot and its top. */
export const FL = 0.056;
export const FH = SL + 0.002;
/** The corners of the grip's rings and of the leather strips round it. */
export const GRIP_CORNER = 0.007;

/** How far a painted mark stands out of the slide's flank, a groove, and a mark down the rib. */
export const PAINT_LIFT = 0.0005;
export const GROOVE_LIFT = 0.0006;
export const RIB_LIFT = 0.0007;
/**
 * Tribal chevrons of bone paint on each flank of the slide: three pointing to the muzzle, each two
 * arms from the flank's top and foot (in by CHEVRON_INSET) to a point at its middle: the first's
 * forward, the step between them.
 */
export const CHEVRON_FIRST = 0.058;
export const CHEVRON_STEP = 0.022;
export const CHEVRON_INSET = 0.008;
/**
 * The serrations at the back and the front of the slide's flanks (the user, 2026-11-28: grooves,
 * each a dark strip a hair proud of its face over a lit lip): the back's and the front's first,
 * their step, their inset from the slide's top and foot, their width.
 */
export const SERRATION_BACK = 0.016;
export const SERRATION_FRONT = 0.152;
export const SERRATION_STEP = 0.0055;
export const SERRATION_INSET = 0.007;
export const SERRATION_W = 0.0022;
/** The screen's glass a hair out of the back face; the bezel's bars' width and height. */
export const GLASS_LIFT = 0.0004;
export const BEZEL_W = 0.004;
export const BEZEL_H = 0.0035;
