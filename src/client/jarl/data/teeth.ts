// The Jarl's teeth as numbers (teeth.ts; the user, 2027-01-01: "improve the white teeth"): his mask's and his own, in his head's
// space: metres from the point of the chin, y up, -z ahead.

/**
 * A tooth: its width, half its thickness, how far from where the two rows meet its root and its tip are (past it: negative), and
 * its shape: an incisor, a canine, a molar.
 */
export type Tooth = [wide: number, thick: number, root: number, tip: number, kind: 0 | 1 | 2];
export interface Jaws {
  /** Their arc seen from above: how far ahead its front is, its half width, its depth. */
  arc: { z: number; wide: number; deep: number };
  /** The heights the upper row and the lower one are set from, and how much higher at their ends. */
  meet: [number, number];
  rise: [number, number];
  /** How far inside the upper row the lower one bites. */
  bite: number;
  /** The teeth of a side from the middle back. */
  rows: [Tooth[], Tooth[]];
  /** The roots' swellings in the steel beyond each tooth: how far on they go, how thick, how far out of the tooth's own middle. */
  roots?: { long: number; thick: number; out: number };
}

/** The mask's: shut, the canines past each other. */
export const MASK_JAWS: Jaws = {
  arc: { z: -0.196, wide: 0.07, deep: 0.08 },
  meet: [0.0565, 0.0565],
  rise: [0.012, 0.012],
  bite: 0.0035,
  rows: [
    [
      [0.0165, 0.0065, 0.027, 0.0005, 0],
      [0.0135, 0.006, 0.027, 0.0015, 0],
      [0.0145, 0.0078, 0.028, -0.0105, 1],
      [0.0135, 0.0075, 0.026, 0.001, 2],
      [0.014, 0.0078, 0.025, 0.0015, 2],
      [0.0175, 0.0082, 0.023, 0.002, 2],
      [0.016, 0.008, 0.021, 0.0025, 2],
    ],
    [
      [0.0125, 0.006, 0.027, 0.001, 0],
      [0.0125, 0.006, 0.027, 0.0005, 0],
      [0.0135, 0.0072, 0.028, -0.007, 1],
      [0.014, 0.0072, 0.026, 0.001, 2],
      [0.0155, 0.0078, 0.025, 0.0015, 2],
      [0.0185, 0.008, 0.023, 0.002, 2],
      [0.016, 0.0078, 0.021, 0.0025, 2],
    ],
  ],
  roots: { long: 0.024, thick: 0.0062, out: 0.0008 },
};
/** His own, in a mouth that snarls open: a beast's canines. */
export const OWN_JAWS: Jaws = {
  arc: { z: -0.1575, wide: 0.046, deep: 0.042 },
  meet: [0.0865, 0.0785],
  rise: [-0.003, 0.006],
  bite: 0.0035,
  rows: [
    [
      [0.0115, 0.0048, 0.024, 0.001, 0],
      [0.0095, 0.0045, 0.024, 0.0015, 0],
      [0.0125, 0.0062, 0.026, -0.0135, 1],
      [0.0095, 0.0055, 0.022, 0.0005, 2],
      [0.0095, 0.0055, 0.02, 0.001, 2],
    ],
    [
      [0.0085, 0.0045, 0.018, 0.001, 0],
      [0.0085, 0.0045, 0.018, 0.0005, 0],
      [0.0115, 0.0058, 0.02, -0.0105, 1],
      [0.0095, 0.0055, 0.017, 0.001, 2],
      [0.0095, 0.0055, 0.015, 0.0015, 2],
    ],
  ],
};
