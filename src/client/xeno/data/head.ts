// The xenomorph's head as numbers (head.ts builds it): metres in the head's frame unless said.
import type { Vec3 } from '../../mesh';
import { CHITIN_X } from './common';

// Its face, a human skull's (the user, 2026-11-15), on the head joint, in front of the dome and in
// the dome's colour: how far forward and how wide it is at each height, from a round forehead down
// to the chin.
export const DEPTH = [
  [0.115, 0.098],
  [0.09, 0.113],
  [0.06, 0.12],
  [0.035, 0.121],
  [0.012, 0.115],
  // Under the carapace's edge the face falls straight, a little back: no muzzle (the user,
  // 2026-11-24: the mouth must not stand out as a beak), the cheeks full down to the chin.
  [-0.012, 0.106],
  [-0.026, 0.1],
  [-0.06, 0.098],
  [-0.08, 0.085],
  // Its underside rounding back: the face's lowest point, where its grid closes, no spike.
  [-0.095, 0.045],
];
/** How deep the throat is behind the mouth, by height, as DEPTH: under the upper jaw's edge (GUM). */
export const THROAT = [
  [-0.026, 0.1],
  [-0.034, 0.052],
  [-0.084, 0.045],
  [-0.095, 0.03],
];
/**
 * Its carapace (the user, 2026-11-24: no eyes; the whole top of the head from their line up smooth,
 * black and glossy. 2026-12-08, the user: head reshaped after a reference sculpt; a dark
 * grey-olive mottled with lighter patches, still glossy, smooth and eyeless): its colour, which
 * mottle() in dome.ts marbles (MOTTLE_DARK to MOTTLE_LIGHT), and how far its edge stands out of the
 * face under it, metres.
 */
export const SHELL = [0.09, 0.092, 0.07];
export const LIP = 0.004;
/**
 * The carapace's edge (the user, 2026-11-24: the top of the skull closes over the lower part along
 * a curve): on the face low over the upper jaw across the mouth (EDGE[0]), rising beside it to
 * EDGE[1] at the face's rim; then along the dome, as a share of each section's half height from
 * its middle, on up to EDGE[2] over RISE metres, and level from there. A rolled rim runs along it
 * (rim()), ROLL thick.
 */
export const EDGE = [-0.021, -0.004, 0.1];
export const [RISE, ROLL] = [0.16, 0.0048];
/** The height of the upper jaw's edge on the face, the throat under it (its jaws, further down). */
export const GUM = -0.026;
/** Its head's chitin: the dome's (the skin's TRIM, soldier.ts) and its face's, the body's own. */
export const HEAD = CHITIN_X;
export const [DARK, TEETH] = [
  [0.02, 0.02, 0.025],
  // Steel bright (the user, 2026-11-16: metal teeth).
  [0.66, 0.68, 0.72],
];
/**
 * The head's front (the user, 2026-11-15: one smooth block with the back): an ellipsoid round the
 * middle of the head, its centre's height and its half width, height and depth. Its rim is the
 * dome's front ring (CREST in skin.ts), so the face, as wide as it at every height, meets the dome
 * with no seam; over the orbits the face is the ellipsoid itself, a smooth forehead.
 */
/**
 * How far the head is carried over its joint (the user, 2026-11-15: a neck that shows): the face
 * here, the dome in skin.ts (PROFILE), the neck's skin run up to it.
 */
export const HEAD_UP = 0.065;

// A lower, flatter forehead (the user, 2026-11-15: too conical), the chin where it was.
// Lower again (the user, 2026-11-24: an egg seen from the front): 1 cm off its top, and the
// section squarer than an ellipse, as the dome's (CREST_E).
export const [EY, EA, EB, EC] = [0, 0.084, 0.095, 0.105];

/** The top of the face. */
export const TOP = EY + EB;
/** The bottom of the chin (the user, 2026-11-15: a short one). */
export const CHIN = EY - EB;

/**
 * Its jaws (the user, 2026-11-24: the gaping jaws of the reference picture, no tongue). The upper
 * one is the face's edge at GUM, the throat falling back under it. The lower one is a piece of its
 * own (jaw()), a U hung open GAPE radians from HINGE (the right one) each side: its rami run
 * forward to an arc ARC[0] wide and ARC[1] deep round the point ARC[2] ahead, in a plane through
 * the hinges.
 */
export const HINGE: Vec3 = [0.05, -0.036, -0.02];
// Shut (the user, 2026-11-24: its mouth closed): the mandible's lip a tooth's length under the
// upper jaw's edge, the teeth clenched between them. It was 0.8, gaping, FLOOR 3 cm lower with it.
export const GAPE = 0.42;
// A narrow mouth (the user, 2026-11-24). Its front flush with the face over it: 1 cm further back,
// as it hung open, the shut mandible sat behind the upper jaw (the user, 2026-11-24).
export const ARC = [0.034, 0.034, -0.055];
/** The height of the mandible's underside, under the chin and at the hinges. */
export const FLOOR = [-0.091, -0.081];

/** The jaw's steps at each level of detail: along each ramus, round its arc, and round its section. */
export const JAW_STEPS = [
  [1, 4, 4],
  [2, 8, 6],
  [2, 8, 6],
  [4, 16, 10],
];
