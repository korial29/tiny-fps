// The Jarl's war mask as numbers (mask.ts); its teeth: data/teeth.ts: a skull forged of steel (the user, 2027-01-01: "strengthen the impression
// of a metal skull, improve the white teeth"; "no horns on the helmet"). In his head's space: metres from the point of the chin,
// y up, -z ahead, his right side's, mirrored.
import type { Vec3 } from '../../mesh';
import type { Flesh } from './body';

/** The steel: the cranium and the face first, MASK_CALM of them, then the bones that stand out of them. */
export const MASK: Flesh[] = [
  { at: [0, 0.2, -0.01], size: [0.13, 0.143, 0.18], k: 0 },
  { at: [0, 0.1, -0.085], size: [0.084, 0.125, 0.104], k: 0.045 },
  // The keel from the brow over the crown to the nape, low.
  { a: [0, 0.262, -0.19], b: [0, 0.324, -0.08], r: [0.013, 0.021], k: 0.032 },
  { a: [0, 0.324, -0.08], b: [0, 0.324, 0.1], r: [0.022, 0.017], k: 0.032 },
  // The brow's ridge: low at the nose, high over the eye, down the eye's outer side to the cheekbone.
  { a: [0, 0.23, -0.192], b: [0.064, 0.246, -0.18], r: [0.023, 0.022], k: 0.012 },
  { a: [0.064, 0.246, -0.18], b: [0.113, 0.222, -0.108], r: [0.022, 0.018], k: 0.01 },
  { a: [0.113, 0.222, -0.108], b: [0.104, 0.152, -0.112], r: [0.016, 0.016], k: 0.012 },
  // The cheekbone, from under the eye back to the ear; the nose's bridge.
  { a: [0.048, 0.136, -0.178], b: [0.1, 0.146, -0.118], r: [0.017, 0.024], k: 0.012 },
  { a: [0.1, 0.146, -0.118], b: [0.118, 0.15, -0.04], r: [0.022, 0.025], k: 0.012 },
  { a: [0, 0.236, -0.2], b: [0, 0.17, -0.207], r: [0.015, 0.0115], k: 0.012 },
  // What the upper teeth are rooted in, and the lower; the chin, square; the jaw back to its hinge.
  { a: [0, 0.1, -0.178], b: [0.046, 0.1, -0.156], r: [0.024, 0.02], k: 0.016 },
  { a: [0, 0.018, -0.176], b: [0.056, 0.026, -0.142], r: [0.02, 0.019], k: 0.012 },
  { a: [0, -0.02, -0.158], b: [0.044, -0.008, -0.142], r: [0.032, 0.031], k: 0.026 },
  { a: [0.05, 0.004, -0.136], b: [0.09, 0.036, -0.08], r: [0.029, 0.024], k: 0.012 },
  { a: [0.09, 0.036, -0.08], b: [0.104, 0.11, -0.042], r: [0.024, 0.016], k: 0.012 },
];
export const MASK_CALM = 2;
/** Cut out of it, sharp: the eye's socket, the nose's, what the teeth stand in. */
export const MASK_HOLES: Flesh[] = [
  { at: [0.058, 0.191, -0.178], size: [0.034, 0.0265, 0.036], k: 0 },
  { a: [0.04, 0.184, -0.21], b: [0.08, 0.196, -0.18], r: [0.022, 0.021], k: 0.01 },
  {
    a: [0.0125, 0.121, -0.2],
    b: [0.001, 0.164, -0.204],
    r: [0.0115, 0.0045],
    flat: [[0, 0, 1], 3],
    k: 0,
  },
  { a: [0, 0.057, -0.212], b: [0.038, 0.058, -0.202], r: [0.027, 0.027], k: 0 },
  { a: [0.038, 0.058, -0.202], b: [0.068, 0.061, -0.175], r: [0.027, 0.026], k: 0 },
  { a: [0.068, 0.061, -0.175], b: [0.084, 0.066, -0.136], r: [0.026, 0.02], k: 0 },
];
/** Hollowed in it, soft: under the cheekbone; the temple. */
export const MASK_HOLLOWS: Flesh[] = [
  { a: [0.074, 0.11, -0.168], b: [0.106, 0.104, -0.078], r: [0.013, 0.025], k: 0 },
];
export const MASK_TEMPLES: Flesh[] = [
  { a: [0.147, 0.222, -0.04], b: [0.138, 0.192, -0.086], r: [0.026, 0.021], k: 0 },
];
/** The room for his head in it, open behind and below. */
export const MASK_ROOM: Flesh[] = [
  { at: [0, 0.18, 0.02], size: [0.108, 0.125, 0.168], k: 0 },
  { a: [0, 0.1, 0.02], b: [0, -0.15, 0.06], r: [0.085, 0.09], k: 0.03 },
  { a: [0, 0.16, 0.08], b: [0, 0.14, 0.3], r: [0.1, 0.11], k: 0.03 },
];
/** The cells its steel is netted in, by level (0 far, 1 near, 3 close). */
export const MASK_CELL: Record<number, number> = { 0: 0.02, 1: 0.0105, 3: 0.006 };

/** The eye burning at the socket's bottom: its points and how thick it is there. */
export const GAZE: [Vec3, number][] = [
  [[0.037, 0.178, -0.164], 0.001],
  [[0.044, 0.1815, -0.163], 0.006],
  [[0.057, 0.188, -0.158], 0.0072],
  [[0.071, 0.196, -0.149], 0.0048],
  [[0.083, 0.203, -0.14], 0.001],
];
/** How far its light goes on the socket's floor. */
export const GAZE_LIGHT = 0.024;
/** The temple's lit seam: its two ends, its thickness. */
export const SEAM: [Vec3, Vec3, number] = [[0.128, 0.219, -0.022], [0.131, 0.225, 0.048], 0.0045];

/** Seams cut in the steel: their points, half their width. The jaw's under its hinge, the brow's plate, the crown's, the one over the ear, the chin's. */
export const GROOVES: [Vec3[], number][] = [
  [[[0.082, 0.044, -0.13], [0.098, 0.058, -0.1], [0.112, 0.084, -0.066], [0.118, 0.1, -0.05]], 0.0034], // prettier-ignore
  [[[0.02, 0.272, -0.2], [0.066, 0.276, -0.17], [0.112, 0.25, -0.1], [0.13, 0.235, -0.03]], 0.0022], // prettier-ignore
  [[[0.024, 0.33, -0.05], [0.07, 0.315, -0.045], [0.11, 0.275, -0.035], [0.13, 0.235, -0.03]], 0.0022], // prettier-ignore
  [[[0.026, 0.28, -0.17], [0.028, 0.33, -0.05], [0.026, 0.33, 0.08]], 0.0018], // prettier-ignore
  [[[0.03, 0.02, -0.19], [0.026, -0.015, -0.19], [0.02, -0.045, -0.165]], 0.0016], // prettier-ignore
];
/** Rivets: where, how big. */
export const RIVETS: [Vec3, number][] = [
  [[0.034, 0.284, -0.18], 0.0042],
  [[0.07, 0.286, -0.16], 0.0042],
  [[0.104, 0.266, -0.11], 0.0042],
  [[0.05, 0.325, -0.062], 0.0042],
  [[0.092, 0.298, -0.055], 0.0042],
  [[0.05, 0.325, -0.03], 0.0042],
  [[0.092, 0.298, -0.02], 0.0042],
  [[0.112, 0.152, -0.09], 0.0045],
  [[0.064, -0.004, -0.15], 0.0045],
  [[0.084, 0.022, -0.11], 0.0045],
];
/** The jaw's hinge: its middle, how wide. */
export const HINGE: [Vec3, number] = [[0.12, 0.112, -0.04], 0.017];
/** What blades left on it: points (either side: x as it is), half the width. */
export const SCRATCHES: [Vec3[], number][] = [
  [[[-0.03, 0.3, -0.16], [-0.052, 0.255, -0.2], [-0.07, 0.226, -0.19]], 0.0026], // prettier-ignore
  [[[-0.066, 0.158, -0.17], [-0.078, 0.138, -0.16], [-0.086, 0.112, -0.14]], 0.0022], // prettier-ignore
  [
    [
      [0.05, 0.31, -0.12],
      [0.08, 0.28, -0.14],
    ],
    0.0013,
  ],
  [
    [
      [0.058, 0.312, -0.11],
      [0.09, 0.28, -0.125],
    ],
    0.001,
  ],
  [
    [
      [0.09, 0.158, -0.13],
      [0.104, 0.142, -0.11],
    ],
    0.0014,
  ],
  [
    [
      [-0.02, 0.0, -0.19],
      [-0.045, -0.022, -0.17],
    ],
    0.0014,
  ],
  [
    [
      [0.01, -0.03, -0.18],
      [0.034, -0.02, -0.18],
    ],
    0.001,
  ],
];
