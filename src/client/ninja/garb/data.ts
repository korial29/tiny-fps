// The ninja's trousers and sleeves (the user, 2026-12-25, on the archer of the Dictator's scene): how
// loose his cloth hangs on his body, and the pieces sewn on it as the marine's uniform is
// (fatigues/). Heights and lifts in metres on the rest pose, angles in degrees round the part's
// loft, 0 the front, + outward.
import type { Dye, Hang, Piece } from '../../fatigues/data';
import { REGION } from '../../skin/head';
import { ARM, LEG } from '../../skin/lofts';

const { JACKET, PANTS, SOLE, STRIPE_LOW } = REGION;

/**
 * How far the cloth hangs off the body: the trousers full from mid-thigh down, close under the side
 * panels and the tabard, which are kept out of the bare thigh (HIPS); the jacket's body and the
 * shoulders, under the straps and the pads, as the skin.
 */
export const GARB_LOOSE: Hang = {
  trunk: [[0, 0]],
  arm: [[0, 0]],
  leg: [
    [0.425, 0],
    [0.52, 0.008],
    [0.62, 0.012],
    [0.7, 0.007],
    [0.78, 0.002],
    [0.93, 0],
  ],
};

/** What of the skin never shows, heights: the forearm inside its guard (KOTE), the waist under the belt (BELT). */
export const FOREARM = [1.0, 1.142];
export const WAIST = [1.012, 1.066];

/** The leather of the ties: a region of the palette the ninja's suit has no more use for (dyed()). */
const TIE: Dye = [STRIPE_LOW, STRIPE_LOW, 0];
const TIE_DARK: Dye = [STRIPE_LOW, SOLE, 0.5];

export const GARB: Piece[] = [
  // The trouser leg, bloused over its tie under the knee.
  {
    name: 'trouser leg',
    on: LEG,
    y: [0.428, 0.655],
    lift: 0.012,
    shape: [
      [0, 0.004],
      [0.08, 0.013],
      [0.2, 0.017],
      [0.5, 0.01],
      [1, 0.002],
    ],
    dye: [PANTS, PANTS, 0],
    folds: [0.007, 0.075],
    row: 0.06,
    from: 1,
    whole: true,
  },
  {
    name: 'knee tie',
    on: LEG,
    y: [0.414, 0.436],
    lift: 0.0075,
    dye: TIE,
    rim: TIE_DARK,
    from: 1,
  },
  // The sleeve, wound from the shoulder to the elbow; the forearm's is under its guard (kote.ts).
  {
    name: 'sleeve',
    on: ARM,
    y: [1.158, 1.315],
    lift: 0.004,
    shape: [
      [0, 0.003],
      [0.15, 0.01],
      [1, 0.0005],
    ],
    dye: [JACKET, JACKET, 0],
    rim: [JACKET, SOLE, 0.6],
    wound: [0.005, 0.034, 0.012],
    from: 1,
    whole: true,
  },
  {
    name: 'elbow tie',
    on: ARM,
    y: [1.152, 1.176],
    lift: 0.0095,
    dye: TIE,
    rim: TIE_DARK,
    from: 1,
  },
];
