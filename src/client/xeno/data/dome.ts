// The xenomorph's dome as numbers (dome.ts builds it): metres in the head's frame before the head is
// grown (HEAD_K, HEAD_X in skin/xeno.ts), its origin the middle of the face (EY over HEAD_UP).

/**
 * The dome's egg (2026-12-08, the user: head reshaped after a reference sculpt; a fat, smooth,
 * elongated egg, highest about a third back, its rear rounding down toward the nape; it was a thin
 * banana whose back swept up). Laid out level, as the head is carried: the head joint is pitched
 * TILT radians face down, so the egg is drawn in a frame turned back by it. Its centre's distance
 * behind the face's middle and height over it, its half length ahead of the centre and behind it,
 * and its half height. Its rear half thins toward the end, `taper` of its height off at most
 * (2026-12-08, the user: the back too thick, the head squat; a longer, slimmer sweep back, its
 * end still rounded), 3 cm longer behind. Its rear half bent down `bend` metres at its end, as
 * how far back to the power `drop` (2026-12-08, the user: the head curving inward at the bottom,
 * after a profile drawing: a banana whose rear hooks down toward the neck, its thick round end
 * about level with the mouth, its underside arched over the neck; then, the curl too weak: its
 * tip's underside about 0.3 of its length under the crest, the crest some 40% back), its end
 * curled `curl` metres forward, its upper half `flat` and its lower `under` as high. Then (the
 * user, 2026-12-08: a loaf, flat then dropping): bent from its middle on, near evenly, its end
 * blunt and thinner, its top one convex arch from the brow to the tip. Then (the user, 2026-12-08:
 * a fat loaf, the drawing's shell slender): its underside raised, `under` of its upper half's
 * height, 4 cm longer behind, and the underside of its end hooked `hook` metres down under it.
 * Its end swollen `knob` of its height again (2026-12-08, the user: a thick round knob, a finger's
 * end curling down, not a blade's point).
 */
export const EGG = {
  back: 0.12,
  up: 0.0,
  fore: 0.17,
  aft: 0.35,
  half: 0.105,
  taper: 0.35,
  bend: 0.05,
  drop: 0.8,
  curl: 0.03,
  flat: 1.05,
  under: 0.35,
  hook: 0.16,
  knob: 0.9,
};
/**
 * The exponent of its rear half, 2 an ellipse (2026-12-08, the user: head reshaped after a
 * reference sculpt; a blunt, fully rounded egg end, it tapered to a point), its rear 5 cm shorter.
 */
export const EGG_END = 3.2;
// Less (2026-12-08, the user: after a profile drawing): its top near level, the rear bent down
// (EGG.bend) instead.
export const TILT = 0.08;
/** How wide the egg is for its height (before HEAD_X narrows the head), and its widest half width. */
export const [EGG_W, EGG_WMAX] = [1.05, 0.108];
/** Over how many metres behind the face's edge the dome turns from the face's rim into the egg. */
export const BLEND = 0.15;

/**
 * Its colour (2026-12-08, the user: head reshaped after a reference sculpt; a dark grey-olive,
 * mottled and marbled with lighter patches, glossy; it was black): the dark ground, the lighter
 * patches, and the noise's scale (cells a metre) and its seed. Darker and greyer, a green-blue
 * cast, darker still toward its rear and its lower edges (DUSK: how much darker at most there,
 * from how far behind the head joint and how far under it, over what span, metres).
 */
// A quarter darker (2026-12-13, the user: the dome stays darker than its body, itself darker;
// [0.06, 0.072, 0.066] and [0.58, 0.63, 0.56] before).
export const [MOTTLE_DARK, MOTTLE_LIGHT] = [
  [0.045, 0.054, 0.05],
  [0.43, 0.47, 0.42],
];
export const [MOTTLE_K, MOTTLE_SEED] = [9, 41];
/** How much lighter the marbling is on the dome's upper half and front: its share, from what height over the head joint, over what span (metres). */
export const CROWN = [0.4, 0.05, 0.1];
export const DUSK = { rear: 0.35, low: 0.35, z: 0.12, y: 0.03, span: 0.25 };

/**
 * Where its round end cap starts, a share of its length, and its rings at each level of detail
 * (2026-12-08, the user: a knob, a curled finger's end).
 */
export const CAP = 0.82;
export const CAP_RINGS = [2, 3, 3, 6];
/** The dome's rings along it and points round each, at each level of detail (far, near, own, close). */
// Far, 6 rings of 10 (2026-12-08: the far xenomorph under 11 000 vertices, the user's 2026-11-16 cap).
export const DOME_STEPS = [
  [6, 10],
  [16, 22],
  [16, 22],
  [30, 44],
];
