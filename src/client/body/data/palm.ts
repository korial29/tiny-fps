// The palm, the thumb's mound and the skin between the fingers as numbers (palm.ts, mound.ts,
// weld.ts and webs.ts shape them): metres in the hand's space unless said.

/** The rings a whole hand's palm is drawn in, from the cuff to where the weld to the fingers starts. */
export const PALM_RINGS = 8;
/** Where a whole hand's palm ends and its weld starts, metres along the hand: 14 mm short of the knuckles. */
export const PALM_END = 0.078;
/** relief(): the shares of the palm from the cuff and from PALM_END over which its relief fades in. */
export const RELIEF_IN = 0.2;
export const RELIEF_OUT = 0.12;
/**
 * What a man's palm has that a tube has not (the user, 2026-11-26: a more real hand), each [its
 * height out of the ring, the angle round it it is at and how wide it is there, the share of the way
 * to PALM_END it is at and how long it is]: the pad along its little finger's edge, the hollow in its
 * middle and the pads under the knuckles.
 */
export const EDGE_PAD = [0.004, 3.75, 0.55, 0.4, 0.3];
export const HOLLOW = [0.003, 4.6, 0.4, 0.62, 0.22];
export const KNUCKLE_PADS = [0.0016, 4.5, 0.9, 0.95, 0.12];
/** The share of the way to PALM_END over which a bare hand's tendons rise out of its back from the cuff. */
export const RIDGE_IN = 0.25;

/** The ring of the thumb its mound ends on (finger()): in the bend of its first joint, so the ball of the thumb and the skin to the palm cover its first bone. */
export const THENAR = 6;
/** How far the mound's foot is drawn out along the palm's edge toward the index, metres. */
export const WEB_REACH = 0.022;
/** How much wider a fully spread thumb's foot is on the palm, for a gentler slope up to it. */
export const FOOT_SPREAD = 0.35;
/** How much the ball of the thumb swells out of the mound, times its height. */
export const BALL = 1.3;
/**
 * The steps a whole hand's mound rises in (the user, 2026-11-26: the ball of the thumb is the
 * largest round thing on a hand, and its facets showed).
 */
export const MOUND_STEPS = 5;

/** How far apart two fingers' roots must be for the weld to take a root's vertex, times FINGER_R. */
export const ROOT_CLEAR = 1.1;
/** A near hand's web between two fingers: how far it rises toward the back or the palm, and back toward the wrist. */
export const WEB_RISE = 0.005;
export const WEB_BACK = 0.003;

/** The rings of a finger the web runs along: its root, its knuckle's two and where its first bone leaves the palm's skin. */
export const SPAN = [1, 2, 3, 4];
/** The sides of a finger's root the weld leaves to the web, of ten: those toward its neighbour past these, over the back and under the palm. */
export const WELD_SIDES = [3, 7];
/** How far the skin between two fingers lies under the line from one to the other at each ring of SPAN, metres: the valley between two knuckles, deeper toward the web. */
export const VALLEY = [0.0025, 0.0035, 0.004, 0.003];
/**
 * How far the web's vertices turn toward its slope (strip()'s `k0`, `k1`): from its root to its
 * edge over the back; at the rounded edge (its middle row at this side of a ring of 10), the row
 * over, the middle and the row under.
 */
export const WEB_TURN = 0.2;
export const WEB_TURN_SPAN = 0.6;
export const EDGE_SIDE = 5.5;
export const EDGE_OVER = 0.8;
export const EDGE_MID = 1.2;
export const EDGE_UNDER = 0.6;
