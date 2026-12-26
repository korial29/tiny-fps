// The Dreadnought's limbs in numbers: each a body between two joints and the plates that follow it
// (outlines in degrees round it, 0 ahead and 90 its right, and metres from the joint). The right side's.
import type { Station } from '../barrel';
import type { Outline } from '../forge';

export interface Limb {
  square: number;
  stations: readonly Station[];
  plates: readonly { at: Outline; thick: number; dark?: boolean }[];
}
const round = (t: number, r: number, k = 1): Station => [t, r * k, r, r];

export const THIGH: Limb = {
  square: 2.7,
  stations: [
    round(-0.24, 0.13),
    round(-0.12, 0.25),
    round(0.15, 0.27),
    round(0.42, 0.23),
    round(0.62, 0.17),
  ],
  plates: [
    {
      at: [
        [-52, -0.12],
        [48, -0.12],
        [40, 0.4],
        [-42, 0.4],
      ],
      thick: 0.07,
    },
    {
      at: [
        [60, -0.02],
        [128, -0.02],
        [120, 0.42],
        [66, 0.42],
      ],
      thick: 0.06,
      dark: true,
    },
  ],
};
export const SHIN: Limb = {
  square: 2.8,
  stations: [
    round(-0.02, 0.17),
    round(0.14, 0.2, 1.1),
    round(0.32, 0.23, 1.1),
    round(0.6, 0.19, 1.1),
    round(0.82, 0.14),
  ],
  plates: [
    {
      at: [
        [-44, 0.06],
        [44, 0.06],
        [50, 0.4],
        [30, 0.74],
        [-30, 0.74],
        [-50, 0.4],
      ],
      thick: 0.085,
    },
    {
      at: [
        [62, 0.12],
        [120, 0.12],
        [112, 0.6],
        [70, 0.6],
      ],
      thick: 0.055,
      dark: true,
    },
    {
      at: [
        [-120, 0.12],
        [-62, 0.12],
        [-70, 0.6],
        [-112, 0.6],
      ],
      thick: 0.055,
      dark: true,
    },
    {
      at: [
        [138, 0.14],
        [222, 0.14],
        [210, 0.52],
        [150, 0.52],
      ],
      thick: 0.06,
    },
  ],
};
/** The guard over the knee, behind it; the knee's and the ankle's axles: radius, half its length. */
export const KNEE = { axle: [0.2, 0.27], hub: [0.12, 0.31] } as const;
export const ANKLE = { axle: [0.13, 0.22], hub: [0.08, 0.25] } as const;

/** A toe from the hub out: metres out, half its width, its underside and its top. Its turns round the foot, degrees. */
export const TOE = {
  rows: [
    [0.1, 0.15, 0.05, 0.33],
    [0.3, 0.17, 0.03, 0.27],
    [0.5, 0.165, 0.03, 0.2],
    [0.6, 0.15, 0.03, 0.17],
  ],
  claw: [
    [0.6, 0.125, 0.015, 0.145],
    [0.7, 0.115, 0.005, 0.11],
    [0.8, 0.075, 0, 0.04],
  ],
  guard: [
    [0.16, 0.13, 0.26, 0.38],
    [0.34, 0.145, 0.2, 0.315],
    [0.52, 0.13, 0.15, 0.225],
  ],
  turns: [-31, 0, 31],
  heel: 180,
  /** The heel is as long as this share of a toe. */
  short: 0.72,
} as const;
/** The foot's hub: radius and height. */
export const HUB = [
  [0.3, 0.03],
  [0.32, 0.1],
  [0.3, 0.27],
  [0.22, 0.34],
  [0.15, 0.36],
] as const;

export const UPPER: Limb = {
  square: 2.6,
  stations: [round(0.02, 0.17), round(0.2, 0.2), round(0.5, 0.18), round(0.72, 0.13)],
  plates: [
    {
      at: [
        [30, 0.22],
        [150, 0.22],
        [140, 0.56],
        [40, 0.56],
      ],
      thick: 0.055,
      dark: true,
    },
  ],
};
/** The shoulder's great guard, on a body of its own: over the floor, from the middle of the shoulder. */
export const PAULDRON = {
  at: [1.17, 0, 0.05],
  square: 2.5,
  stations: [
    [2.42, 0.38, 0.5, 0.48],
    [2.62, 0.42, 0.55, 0.53],
    [2.9, 0.41, 0.55, 0.53],
    [3.12, 0.32, 0.45, 0.43],
    [3.25, 0.17, 0.27, 0.26],
    [3.29, 0.08, 0.13, 0.13],
  ] as Station[],
  plates: [
    {
      at: [
        [-22, 2.79],
        [202, 2.79],
        [196, 3.22],
        [-16, 3.22],
      ],
      thick: 0.09,
    },
    {
      at: [
        [0, 2.48],
        [180, 2.48],
        [188, 2.75],
        [-8, 2.75],
      ],
      thick: 0.07,
      dark: true,
    },
  ] as { at: Outline; thick: number; dark?: boolean }[],
  /** The emblem (the left one), and the pale bars (the right one): degrees and height of its middle, half its size. */
  crest: [90, 3, 0.17],
} as const;

/** The gun's arm, from behind to its mouth: metres from z = back. */
export const GUNARM: Limb & { back: number } = {
  back: 0.54,
  square: 3.4,
  stations: [
    [0, 0.17, 0.17, 0.17],
    [0.1, 0.25, 0.25, 0.24],
    [0.5, 0.27, 0.28, 0.27],
    [0.86, 0.22, 0.23, 0.23],
    [1.02, 0.2, 0.2, 0.2],
  ],
  plates: [
    {
      at: [
        [-48, 0.1],
        [48, 0.1],
        [44, 0.9],
        [-44, 0.9],
      ],
      thick: 0.07,
    },
    {
      at: [
        [56, 0.16],
        [124, 0.16],
        [118, 0.8],
        [62, 0.8],
      ],
      thick: 0.06,
    },
    {
      at: [
        [-124, 0.16],
        [-56, 0.16],
        [-62, 0.8],
        [-118, 0.8],
      ],
      thick: 0.06,
      dark: true,
    },
  ],
};
/** The barrels: half their thickness, how long; the plates that clamp them, metres along; the belt's drum. */
export const BARRELS = {
  n: 6,
  r: 0.054,
  long: 1.05,
  clamps: [0.06, 0.42, 0.86],
  shaft: 0.075,
} as const;
export const DRUM = { at: [1.36, 1.6, 0.24], r: 0.25, wide: 0.19 } as const;

export const FISTARM: Limb = {
  square: 2.9,
  stations: [
    round(-0.18, 0.14),
    round(-0.06, 0.24),
    round(0.28, 0.31),
    round(0.56, 0.28),
    round(0.74, 0.2),
  ],
  plates: [
    {
      at: [
        [-50, -0.02],
        [50, -0.02],
        [44, 0.62],
        [-44, 0.62],
      ],
      thick: 0.08,
    },
    {
      at: [
        [-128, 0.04],
        [-60, 0.04],
        [-66, 0.6],
        [-120, 0.6],
      ],
      thick: 0.07,
    },
    {
      at: [
        [62, 0.06],
        [122, 0.06],
        [116, 0.58],
        [68, 0.58],
      ],
      thick: 0.06,
      dark: true,
    },
    {
      at: [
        [140, 0.08],
        [220, 0.08],
        [214, 0.56],
        [146, 0.56],
      ],
      thick: 0.06,
      dark: true,
    },
  ],
};
/** The palm: radius and metres along the arm from the wrist. */
export const PALM = [
  [0.15, -0.02],
  [0.2, 0.04],
  [0.3, 0.14],
  [0.31, 0.27],
  [0.24, 0.34],
  [0.16, 0.35],
] as const;
/** A finger's last piece from its joint: metres out of the fist's axis, along it, half its width and half its thickness. */
export const CLAW = [
  [0.37, 0.5, 0.115, 0.095],
  [0.375, 0.64, 0.12, 0.1],
  [0.33, 0.78, 0.105, 0.085],
  [0.23, 0.9, 0.08, 0.06],
  [0.1, 0.97, 0.045, 0.025],
] as const;
