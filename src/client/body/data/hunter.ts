// The Hunter's equipment in the own view as numbers (hunter.ts fits and places it): metres, and
// the camera's space (right, up, forward) for the cannon's post.
import type { Vec3 } from '../../mesh';

/**
 * A bracer on its first-person forearm at rest, a smooth thick tube (the runner's, cut from
 * his forearm's facets, is angular this close): from the wrist over the whole forearm (BRACER_TOP), each ring an ellipse round the skin's slice there, which holds all of the
 * slice, BRACER_GAP off it; the inner face, then BRACER_THICK out, the outer, and rims at both ends.
 * Its colour and layer are the runner's bracer's (`source`).
 */
export const BRACER_GAP = 0.008;
/** The bracer's thickness, its outer face off its inner one. */
export const BRACER_THICK = 0.006;
/** How far from the wrist toward the elbow the bracer reaches. */
export const BRACER_TOP = 0.8;
/** The share of the bracer, at its elbow's end, over which it slopes down onto the arm. */
export const BRACER_BEVEL = 0.035;
/** Where the grooves round the bracer's outer face lie, of the way from the wrist. */
export const BRACER_GROOVES = [0.2, 0.4, 0.6, 0.8];
/** A groove's half width (of the bracer's length) and its depth, metres. */
export const GROOVE_W = 0.02;
export const GROOVE_DEPTH = 0.0025;
/** How far into the skin the sloped end sinks, so no gap shows round it. */
export const BRACER_SINK = 0.003;
/** The bracer's sides round the arm. */
export const BRACER_SIDES = 28;
/** The skin it is fitted round starts this much of the forearm above the wrist, clear of the hand's heel. */
export const BRACER_CLEAR = 0.1;
/** The skin's rings are some 2.5 cm apart: those this near a ring's height are its slice. */
export const SLICE = 0.026;
/** How much a groove darkens the face. */
export const GROOVE_DARK = 0.45;
/** How far up the arm the wrist's mouth runs into the skin. */
export const MOUTH_DEEP = 0.01;
/** The runner's wrist, where a bracelet's lower rim sits (mirrored for the left), and how much of its size the first-person wrist keeps. */
export const RUNNER_WRIST: Vec3 = [0.392 * 1.08, 0.884 * 1.2, -0.002 * 1.104];
export const WRIST_FIT = 0.78;
/**
 * The cannon's post in the own view: it stands on the left shoulder, at SHOULDER in the camera's
 * space (right, up, forward), and is ARM metres long to the cannon's hinge. Stowed, it lies back
 * behind the shoulder, out of sight; out, it swings up and forward so the cannon rides over the
 * left of the view and the post comes in from the bottom left corner, fixed to the shoulder (the
 * user, 2026-11-23). Its turn about the camera's right, ARM_DOWN stowed and ARM_UP out.
 */
export const SHOULDER: Vec3 = [-0.39, -0.34, 0.13];
/** How much stouter the post is in the own view than on the runner. */
export const POST_THICK = 1.1;
export const ARM = 0.4;
export const ARM_DOWN = 1.6;
export const ARM_UP = -0.46;
/** The post leans in towards the middle of the view as it rises (a turn about the forward axis). */
export const LEAN = -0.35;
