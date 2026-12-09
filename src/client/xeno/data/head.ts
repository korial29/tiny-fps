// The xenomorph's head as numbers (head.ts builds it): metres in the head's frame unless said.
import type { Vec3 } from '../../mesh';
import { CHITIN_X } from './common';

// Its face, a human skull's (the user, 2026-11-15), on the head joint, in front of the dome and in
// the dome's colour: how far forward and how wide it is at each height, from a round forehead down
// to the chin.
// 2026-12-08, the user: head reshaped after a reference sculpt; the face big and forward, under
// the carapace's visor: from the brow down, 2 cm further forward than it was.
export const DEPTH = [
  [0.115, 0.11],
  [0.09, 0.13],
  [0.06, 0.14],
  [0.035, 0.141],
  [0.012, 0.135],
  // Under the carapace's edge the face falls straight, a little back: no muzzle (the user,
  // 2026-11-24: the mouth must not stand out as a beak), the cheeks full down to the chin.
  [-0.012, 0.126],
  [-0.026, 0.12],
  [-0.06, 0.112],
  [-0.08, 0.095],
  // Its underside rounding back: the face's lowest point, where its grid closes, no spike.
  [-0.095, 0.045],
];
/** How deep the throat is behind the mouth, by height, as DEPTH: under the upper jaw's edge (GUM). */
export const THROAT = [
  [-0.026, 0.12],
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
 * (rim()), ROLL thick. 2026-12-08, the user: head reshaped after a reference sculpt; no flat rim
 * line, the lower edge higher in the middle and lower at the front and the back: from FALL of the
 * dome's length on it sinks to EDGE[3] at its end, the dome's rear tucked down over the tubes.
 */
export const EDGE = [-0.021, -0.004, 0.22, -0.7];
// The rolled rim thinner (2026-12-08, the user: head reshaped after a reference sculpt; the dome
// flowing into the ribbed tubes, no separate lip): it was 0.0048.
export const [RISE, ROLL, FALL] = [0.13, 0.0028, 0.45];
/** The height of the upper jaw's edge on the face, the throat under it (its jaws, further down). */
export const GUM = -0.026;
/**
 * The mouth's half width, where the face falls back into the throat (it was 0.036; 2026-12-08, the
 * user: head reshaped after a reference sculpt; a large mouth, as wide as its upper teeth).
 */
export const MOUTH_W = 0.046;
/** Its head's chitin: the dome's (the skin's TRIM, soldier.ts) and its face's, the body's own. */
export const HEAD = CHITIN_X;
/**
 * Its face's, its jaw's and its cheeks' chitin, on CHITIN (2026-12-08, the user: head reshaped
 * after a reference sculpt; face and ribs a metallic grey-blue): lighter and bluer than the body's,
 * the tubes and folds under the dome hiding where it meets the neck's.
 */
export const FACE_X = [0.11, 0.125, 0.155];
/**
 * Far, its face's and its jaw's, plain (no chitin's sky sheen): a dark grey as they read close
 * (2026-12-08: a saturated blue blob at a distance).
 */
export const FACE_FAR = [0.1, 0.104, 0.112];
/**
 * Its lower jaw's, lighter: lit from above, its underside read as a dark wedge (2026-12-08). A
 * neutral silvery grey, glossy on MOTTLED as the lips: on CHITIN it took the sky's blue sheen.
 */
export const JAW_X = [0.22, 0.22, 0.23];
export const [DARK, TEETH] = [
  [0.02, 0.02, 0.025],
  // Steel bright (the user, 2026-11-16: metal teeth); silver-white, polished (2026-12-08, the
  // user: head reshaped after a reference sculpt).
  [0.78, 0.79, 0.82],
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
/**
 * How far its head's pieces (the face, the dome, the jaw and what is on them) are tilted face up
 * about the head joint, radians (2026-12-08, the user: head reshaped after a reference sculpt; the
 * face forward and the teeth near upright in profile): the joint is carried face down.
 */
// Less on 2026-12-08's fifth pass (the user: the head's proportions as the reference's, its dome's
// back higher over the shoulders, the snout down; 0.45 before).
export const LIFT = 0.2;
/**
 * How far its head's pieces are carried off the head joint, in its frame, metres: up and a little
 * forward (2026-12-08, the user: the head sunk into the shoulders; a neck that shows between the
 * dome's underside and the shoulders).
 */
// Longer on 2026-12-08's fifth pass (the user: the head's proportions to the body as the
// reference's, its top higher over the shoulders; [0, 0.07, -0.02] before). Short again and
// forward (2026-12-08, the user: the neck far too long; the reference's head sits low, its jaw at
// the top of the shoulder hoods, carried ahead; [0, 0.13, -0.03] before).
export const NECK = [0, 0.05, -0.07];

// A lower, flatter forehead (the user, 2026-11-15: too conical), the chin where it was.
// Lower again (the user, 2026-11-24: an egg seen from the front): 1 cm off its top, and the
// section squarer than an ellipse, as the dome's (CREST_E).
// Deeper (2026-12-08, the user: head reshaped after a reference sculpt; the front of the
// carapace a visor reaching forward over the teeth).
export const [EY, EA, EB, EC] = [0, 0.084, 0.095, 0.13];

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
// Lower (2026-12-08): the jaw hangs low at the front with little gape, its teeth near upright.
export const HINGE: Vec3 = [0.05, -0.07, -0.02];
// Shut (the user, 2026-11-24: its mouth closed), it was 0.42, 0.8 before, gaping. Parted
// (2026-12-08, the user: head reshaped after a reference sculpt; lips drawn back, teeth bared):
// the lower fangs' tips reach up to the upper ones'. Near shut (2026-12-08, the user: the mouth
// opened as the reference's): the rows' tips a few millimetres apart, the lips still drawn back.
export const GAPE = 0.06;
// A narrow mouth (the user, 2026-11-24), then a large one (2026-12-08, the user: head reshaped
// after a reference sculpt): the arc as wide as the upper row of teeth. Its front flush with the
// face over it.
// Its lower row inside the upper one, which overlaps it in front (2026-12-08); narrower (2026-12-08).
export const ARC = [0.035, 0.04, -0.072];
/** The height of the mandible's underside, under the chin and at the hinges: a strong jaw (2026-12-08). */
// Rounder and tapering back to the neck (2026-12-08): higher at the hinges. Shallower, a bony
// chin tapering into the throat (2026-12-08, the user: a narrower, shorter jaw, no wide muzzle).
export const FLOOR = [-0.106, -0.086];
/**
 * The mandible's half height (jawH()): at its ends, how much deeper at the chin, and over what half
 * width. Its top 6 to 10 mm lower (2026-12-08, the user: the lower lip pulled down as far as the
 * upper one is up): the lower teeth stand on a bared gum (GUM_RISE) over it.
 */
export const JAW_H = [0.01, 0.009, 0.034];
/** And its half width at the ends and how much wider at the chin: narrow, about the row's (2026-12-08). */
export const JAW_W = [0.007, 0.003, 0.03];

/** The jaw's steps at each level of detail: along each ramus, round its arc, and round its section. */
export const JAW_STEPS = [
  [2, 6, 5],
  [2, 8, 6],
  [2, 8, 6],
  [4, 16, 10],
];

/**
 * Its head tipped snout down when the back of its head would lie along its back (nape() in nape.ts,
 * 2026-12-08, pass 19b, the coordinator: with the short neck the dome's rear sank into the dorsal
 * tubes' roots on all fours and in the feast): the least angle, radians, the back of the head
 * points out of the chest's back, outside the feast and in it (1.5 standing, 0.8 crawling, under
 * 0 on all fours and near 0 biting before).
 */
export const NAPE = [0.35, 0.75];
