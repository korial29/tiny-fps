// The xenomorph's mouth and belly as numbers (mouth.ts builds them): metres in the head's frame unless said.

/**
 * The chitin under its carapace (the user, 2026-11-24: glossy black from the eyes' line up), on the
 * head joint: the underside of the dome, the arc of its sections under the carapace's edge (edgeAt()) set BELLY metres out of it, its two edges turned in under the
 * carapace. At the face's edge it is no further out than the face's rim, which covers it.
 */
export const BELLY = 0.003;
/**
 * Its colour, plain (2026-12-08, the user: head reshaped after a reference sculpt; no scaly band
 * between the dome's rim and the tubes): the tubes' dark blue-grey; it was the chitin's (HEAD).
 */
export const BELLY_X = [0.075, 0.088, 0.11];

/**
 * Its teeth (2026-12-08, the user: head reshaped after a reference sculpt; lips drawn back, teeth
 * bared, an upper row of long curved silver-white fangs, bigger at the front, and a lower row; the
 * four human incisors of 2026-11-25 gave way to the front fangs): how many above and below, the
 * upper row's half width at the gum, the lower row's half angle round the mandible's arc (radians),
 * and how far from the middle a tooth keeps most of the front's size (metres, a Gaussian's width).
 */
export const TEETH_ROW = { upper: 12, lower: 12, half: 0.047, arc: 1.4, front: 0.022 };
/** A fang's length at the corners and how much longer at the front, then its root's radius the same way. */
export const UPPER_FANG = [0.013, 0.029, 0.0028, 0.0026];
export const LOWER_FANG = [0.012, 0.022, 0.0026, 0.0019];
/** A fang down its length: how far along, and its radius as a share of its root's. */
export const FANG = [
  [0, 1],
  [0.35, 0.86],
  [0.7, 0.55],
  [1, 0.08],
];
/** How far its tip curls back, a share of its length. */
export const FANG_HOOK = 0.28;
/**
 * The strands across each cheek, from the upper lip and the cheek down to the lower jaw: the upper
 * end's distance out from the middle and height on the face, the share of the ramus the lower end
 * is on from the hinge, and the radius at the ends.
 */
export const STRANDS = [
  [0.044, -0.026, 0.85, 0.0019],
  [0.05, -0.02, 0.62, 0.0018],
  [0.056, -0.014, 0.4, 0.0017],
];
/** How far the strands sag at their middles, metres. */
export const SAG = 0.008;
/**
 * The lips' and the gums' colour, glossy on MOTTLED, a neutral silvery grey (2026-12-08, the user: head reshaped after a reference
 * sculpt; a silvery grey sheen, they were the near black sinew), and the cheeks' folds' (lighter,
 * silvery highlighted).
 */
export const [LIPS, BONE_X] = [
  [0.3, 0.3, 0.31],
  [0.26, 0.26, 0.27],
];

/**
 * The ribbed tubes under its dome (hoses(), 2026-12-08, the user: head reshaped after a reference
 * sculpt; a deep mass of ribbed tubes from cheek to nape): how many each side and the steps along
 * each at each level of detail (far, near, own, close), their radius, where they start behind the
 * face's edge (metres) and end (a share of the dome's length), how far round the dome's section the
 * lowest one lies (radians from its top) and the highest one under the carapace's edge, and how
 * bright the shader paints them; at the cheek they are packed in `fan` of the band they spread
 * over behind, and they end where the dome's rear tucks down over them.
 */
export const HOSES = {
  count: [0, 4, 4, 6],
  steps: [0, 12, 12, 28],
  r: 0.0135,
  from: 0.005,
  to: 0.7,
  low: 2.55,
  under: -0.05,
  fan: 0.6,
  shade: 1.35,
};

/**
 * The bony folds on each cheek (folds() in cheek.ts, 2026-12-08, the user: head reshaped after a
 * reference sculpt; bony folds on the cheek between the mouth and the ribbed tubes): each a ridge
 * laid on the face from its upper end, beside the mouth's corner under the carapace's edge, down
 * and out toward the jaw's angle, bowed out of the face: [x, y] of its upper end and of its lower
 * one (the face's frame), how far it bows out (metres) and its radius at the middle.
 */
export const FOLDS: [number[], number[], number, number][] = [
  [[0.048, -0.02], [0.054, -0.088], 0.006, 0.0075],
  [[0.057, -0.014], [0.064, -0.08], 0.008, 0.009],
  [[0.066, -0.01], [0.072, -0.068], 0.008, 0.0095],
  [[0.074, -0.01], [0.078, -0.052], 0.006, 0.008],
];
/** The steps along each fold and round it, at each level of detail (far, near, own, close). */
export const FOLD_STEPS = [
  [0, 0],
  [6, 5],
  [6, 5],
  [12, 8],
];
