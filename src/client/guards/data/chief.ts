// The bare head of the guards' chief (the user, 2026-12-30: "no helmet, we will see his face: a man with white hair and a
// scar that bars a dead eye"): the marine's head under traits, colours and lines of its own (chief/face.ts), and his
// hair (chief/hair.ts). Clean-shaven, near sixty. Metres in the rest pose, +x his right: the scar and the dead eye are on his left.
import { CH } from '../../face/features';

/** His colours (linear): a weathered skin, white hair, the dark eye that is left to him. */
export const HEAD = {
  skin: [0.56, 0.37, 0.27],
  /** The same on his own pieces, which are lit without the skin's warmth (mesh.ts SKIN_LAYER). */
  over: [0.7, 0.44, 0.31],
  hair: [0.96, 0.95, 0.94],
  /** Between two locks. */
  groove: [0.3, 0.3, 0.33],
  brow: [0.8, 0.78, 0.75],
  iris: [0.07, 0.045, 0.03],
  /** How dark what his razor leaves is, 0 to 1. */
  beard: 0.1,
};

/** His face's own traits (face/features.ts): a wide hard jaw, hollow cheeks, a heavy ridge, thin lips, a long nose. */
export const TRAIT: readonly (readonly [ch: number, w: number])[] = [
  [CH.WIDTH, 0.15],
  [CH.CHIN, 0.6],
  [CH.JOWL, 0.75],
  [CH.CHEEK, -1.3],
  [CH.NOSE_W, 0.45],
  [CH.NOSE_L, 0.9],
  [CH.RIDGE, 1.3],
  [CH.LIPS, -0.9],
  [CH.EARS, 0.3],
  [CH.HAIR, 0],
  [CH.LIDS, 0.6],
  [CH.ASYM, -0.6],
];

/** The scar, from over his brow down across the eye to the cheek: x, y, its half-width. */
export const SCAR = {
  path: [
    [-0.0215, 1.748, 0.0006],
    [-0.024, 1.737, 0.0021],
    [-0.0268, 1.724, 0.0027],
    [-0.029, 1.713, 0.0034],
    [-0.0312, 1.703, 0.0028],
    [-0.0335, 1.69, 0.0024],
    [-0.0368, 1.676, 0.0028],
    [-0.0405, 1.663, 0.003],
    [-0.0435, 1.651, 0.0024],
    [-0.0462, 1.638, 0.0006],
  ],
  /** Across it, of its half-width: how proud of the skin (m), its colour from `edge` (0) to `pale` (1), his skin's under 0. */
  across: [
    [-1.4, 0.0003, -1],
    [-0.75, 0.0007, 0.55],
    [0, 0.0002, 1.1],
    [0.75, 0.0007, 0.55],
    [1.4, 0.0003, -1],
  ],
  pale: [1.12, 0.79, 0.73],
  edge: [0.46, 0.23, 0.18],
};

/** The dead eye: a milky ball over the living one, its lids `shut` this far (the upper, the lower), and still. */
export const DEAD = {
  milk: [1.05, 1.1, 1.1],
  ghost: [0.62, 0.72, 0.76],
  rim: [0.4, 0.24, 0.2],
  /** How far it stands before the living one's ball, its lids before that one's (m). */
  proud: 0.0013,
  lid: 0.0013,
  shut: [0.2, 0.02],
};

/** The lines age has cut, each a path of x, y on his right, its half-width (m) and its depth of tone; `both` sides, or as drawn. */
export const LINES: readonly {
  at: readonly (readonly number[])[];
  w: number;
  k: number;
  both: boolean;
}[] = [
  // Across the brow.
  {
    at: [
      [-0.04, 1.729],
      [-0.022, 1.733],
      [0, 1.7305],
      [0.021, 1.734],
      [0.043, 1.7285],
    ],
    w: 0.0014,
    k: 0.28,
    both: false,
  },
  {
    at: [
      [-0.036, 1.7405],
      [-0.018, 1.7445],
      [0.003, 1.742],
      [0.024, 1.745],
      [0.038, 1.741],
    ],
    w: 0.0014,
    k: 0.28,
    both: false,
  },
  {
    at: [
      [-0.024, 1.753],
      [-0.008, 1.7555],
      [0.012, 1.754],
      [0.027, 1.7555],
    ],
    w: 0.0011,
    k: 0.2,
    both: false,
  },
  // Between the brows.
  {
    at: [
      [0.0065, 1.7025],
      [0.0058, 1.711],
      [0.0072, 1.72],
    ],
    w: 0.0013,
    k: 0.33,
    both: false,
  },
  {
    at: [
      [-0.0062, 1.7035],
      [-0.0066, 1.7105],
      [-0.0055, 1.7165],
    ],
    w: 0.0012,
    k: 0.28,
    both: false,
  },
  // From the nose's wing round the mouth, the bag under the eye, the eye's corner.
  {
    at: [
      [0.0175, 1.656],
      [0.0235, 1.646],
      [0.029, 1.633],
      [0.0302, 1.6235],
    ],
    w: 0.0018,
    k: 0.33,
    both: true,
  },
  {
    at: [
      [0.018, 1.679],
      [0.027, 1.6735],
      [0.037, 1.6745],
      [0.045, 1.679],
    ],
    w: 0.0014,
    k: 0.23,
    both: true,
  },
  {
    at: [
      [0.0515, 1.692],
      [0.057, 1.695],
      [0.062, 1.7],
    ],
    w: 0.0011,
    k: 0.25,
    both: true,
  },
  {
    at: [
      [0.0515, 1.687],
      [0.058, 1.686],
      [0.063, 1.6875],
    ],
    w: 0.0011,
    k: 0.25,
    both: true,
  },
];

/** His brows, bushy: how thick over the ridge (m), how much taller than the marine's. */
export const BROWS = { thick: 0.0026, tall: 1.25, cols: 9 };

/**
 * His hair, longish, combed back over the ears' tops down to the nape (the user's pick of two, 2026-12-30): every lock
 * runs back from the hairline over the head to its end, `s` from 0 (the middle) to 1 (over the ear).
 */
export const HAIR = {
  /** How far off the skull it stands at the front, over the crown, behind and at its end: in the middle, then over the ear. */
  off: [
    [0.013, 0.007],
    [0.0165, 0.014],
    [0.018, 0.017],
    [0.016, 0.015],
  ],
  /** Where it ends behind: its height in the middle of the nape and behind the ear, and how far round to the ear. */
  hem: { mid: 1.578, side: 1.598, round: 1.42 },
  /** Locks from ear to ear, how deep between two (m), how uneven their ends and how much shorter a gap's (of their way). */
  locks: 11,
  deep: 0.008,
  ends: 0.09,
  notch: 0.012,
  /** The least it stands off the skull, in a gap (m). */
  least: 0.007,
  /** How far over the ear its side runs (of the way up). */
  ear: 0.02,
  /** Across a lock, from the gap before it: where, how full (1 its ridge); at each level of detail, with the rows along it. */
  across: {
    0: [[0.5, 0.7]],
    1: [
      [0, 0],
      [0.45, 1],
    ],
    3: [
      [0, 0],
      [0.3, 1],
      [0.72, 0.72],
    ],
  } as Record<number, number[][]>,
  rows: { 0: 6, 1: 9, 3: 9 } as Record<number, number>,
};
