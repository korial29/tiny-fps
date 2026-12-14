// The xenomorph's mouth and belly as numbers (mouth.ts builds them): metres in the head's frame unless said.
import type { Vec3 } from '../../mesh';
import { TUBE_SHADE } from './common';

/**
 * The chitin under its carapace (the user, 2026-11-24: glossy black from the eyes' line up), on the
 * head joint: the underside of the dome, the arc of its sections under the carapace's edge (edgeAt()) set BELLY metres out of it, its two edges turned in under the
 * carapace. At the face's edge it is no further out than the face's rim, which covers it.
 */
export const BELLY = 0.003;
/**
 * Its teeth (2026-12-08, the user: near-human teeth, short incisors; supersedes the fangs of the
 * reference sculpt, as the human incisors of 2026-11-25): lips drawn back, two rows bared, how many
 * above and below, the upper row's half width at the gum and the lower row's half angle round the
 * mandible's arc (radians).
 */
export const TEETH_ROW = { upper: 12, lower: 12, half: 0.047, arc: 1.4 };
/**
 * A tooth of each kind, short and blunt as a man's scaled to the head: an incisor, flat edged; a
 * canine, a little longer, its tip rounded; a premolar or molar, short and broad, flat. Its length
 * and its radius (metres), and whether its tip is rounded.
 */
export const TOOTH: [number, number, boolean][] = [
  [0.011, 0.0042, false],
  [0.0135, 0.0038, true],
  [0.0075, 0.0046, false],
];
/** The kind of each tooth from the middle of a row out: two incisors, a canine, then the molars. */
export const KINDS = [0, 0, 1, 2, 2, 2];
/** How high the lower gum, bared, rises over the mandible's top to the teeth's roots (2026-12-08). */
export const GUM_RISE = 0.008;
/** The lower teeth's size, a share of the upper's. */
export const LOWER = 0.85;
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
 * The gums' colour, glossy on MOTTLED, a neutral silvery grey (2026-12-08, the user: head reshaped
 * after a reference sculpt; a silvery grey sheen, they were the near black sinew). The lips, the
 * strands and the cheeks' folds had it or a near one: they are its body's chitin since 2026-12-13.
 */
export const GUMS = [0.3, 0.3, 0.31];

/**
 * The ribbed tubes under its dome (hoses(), 2026-12-08, the user: head reshaped after a reference
 * sculpt; a deep mass of ribbed tubes from cheek to nape): how many each side and the steps along
 * each at each level of detail (far, near, own, close), their radius, where they start behind the
 * face's edge (metres) and end (a share of the dome's length), how far round the dome's section the
 * lowest one lies (radians from its top) and the highest one under the carapace's edge, and how
 * bright the shader paints them (TUBE_SHADE, 1.35 before 2026-12-13); at the cheek they are packed in `fan` of the band they spread
 * over behind, and they end where the dome's rear tucks down over them, far back, under its bent
 * rear (2026-12-08).
 */
// Finer and more of them over the same band (2026-12-13, the user: the neck's and jaw's tubes
// slimmer): 4, 4 and 6 each side of 0.0135 before. `stagger` is how much further on each starts than
// the one under the edge and `trail` how much sooner each ends than the lowest (0.02 and 0.03 a
// tube before, over four to six): the whole bundle's, so more tubes do not shift its ends. `proud`
// is how far out of the skin their middles lie against their radius (0.55 before): finer, they
// left the dome's lower outline bare.
export const HOSES = {
  count: [0, 6, 6, 9],
  steps: [0, 12, 12, 28],
  r: 0.009,
  from: 0.005,
  to: 0.8,
  low: 2.55,
  under: -0.05,
  fan: 0.6,
  proud: 0.8,
  stagger: [0, 0.06, 0.06, 0.1],
  trail: [0, 0.09, 0.09, 0.15],
  shade: TUBE_SHADE,
};

/**
 * Far, its tubes' mass each side (hoses()): its radius, then its neck, from under the dome down
 * (metres in the head's frame), and its radius (2026-12-08, the user: no hollow over a thin neck).
 */
export const FAR: [number, Vec3[], number] = [
  0.03,
  [
    [0, -0.03, 0.04],
    [0, -0.17, 0.06],
  ],
  0.035,
];

/**
 * The bony folds on each cheek (folds() in cheek.ts, 2026-12-08, the user: head reshaped after a
 * reference sculpt; bony folds on the cheek between the mouth and the ribbed tubes): each a ridge
 * laid on the face from its upper end, beside the mouth's corner under the carapace's edge, down
 * and out toward the jaw's angle, bowed out of the face: [x, y] of its upper end and of its lower
 * one (the face's frame), how far it bows out (metres) and its radius at the middle.
 */
// Finer, six where there were four over the same stretch (2026-12-13, the user: the tubes round the
// jaw slimmer; radii 0.0075, 0.009, 0.0095 and 0.008 before).
export const FOLDS: [number[], number[], number, number][] = [
  [[0.048, -0.02], [0.054, -0.089], 0.006, 0.0055],
  [[0.054, -0.016], [0.0605, -0.085], 0.007, 0.006],
  [[0.0575, -0.013], [0.0635, -0.08], 0.008, 0.0062],
  [[0.061, -0.011], [0.0665, -0.073], 0.008, 0.0062],
  [[0.067, -0.01], [0.072, -0.063], 0.007, 0.006],
  [[0.0745, -0.01], [0.079, -0.051], 0.006, 0.0055],
];
/** The steps along each fold and round it, at each level of detail (far, near, own, close). */
export const FOLD_STEPS = [
  [0, 0],
  [6, 5],
  [6, 5],
  [12, 8],
];

/**
 * Near and close, its throat (belly() in mouth.ts): a column from under the jaw's back, down and
 * back into the neck (not straight down: on all fours it hung under the chest), in the head's
 * frame before grow() (metres), and its radius at each end, the neck's pipes wound over it
 * (2026-12-08, the user: the neck far too long; the reference's is short, thick and corded; the
 * sky showed through the pipes under the jaw).
 */
// Its end further down and 10 cm less far back on 2026-12-09 ([0, -0.1, 0.14] before): under the
// head tipped down over its shoulders (STAND_BEND in data/stand.ts) it stood out behind the jaw as
// a box.
export const THROAT_COL: [Vec3[], number[]] = [
  [
    [0, -0.02, 0.045],
    [0, -0.065, 0.085],
    [0, -0.16, 0.04],
  ],
  [0.036, 0.04, 0.036],
];
/**
 * The column's colour: the dark of the throat's inside, not the body's (2026-12-13): its end shows over the
 * chest as it crouches, and in the body's colour it read as a pale stub.
 */
export const THROAT_DARK = [0.03, 0.032, 0.036];
