// The Dreadnought's hull in numbers: its body, the plates that follow it (outlines in degrees round it from
// ahead, 90 its right, and metres over the floor), the head sunk in it, the racks. Metres.
import type { Barrel, Station } from '../barrel';
import type { Outline } from '../forge';

export const HULL: Barrel = {
  at: [0, 0, 0.05],
  dir: [0, 1, 0],
  front: [0, 0, -1],
  square: 3.1,
  stations: [
    [1.86, 0.5, 0.52, 0.46],
    [2.02, 0.7, 0.74, 0.6],
    [2.3, 0.87, 0.9, 0.74],
    [2.65, 0.95, 0.93, 0.8],
    [2.95, 0.95, 0.83, 0.8],
    [3.18, 0.86, 0.62, 0.7],
    [3.36, 0.62, 0.36, 0.52],
    [3.42, 0.4, 0.2, 0.36],
  ],
  // The chest's hollow, seen once its plates are off; the reactor's; the vents'.
  pits: [
    [0, 2.62, 0.4, 0.36, 0.34],
    [180, 2.62, 0.46, 0.46, 0.2],
    [140, 2.83, 0.17, 0.24, 0.07],
    [-140, 2.83, 0.17, 0.24, 0.07],
  ],
};

/** The front plates, torn off before CORE: the breast's two, the prow. */
export const FRONT: readonly { key: string; at: Outline; thick: number }[] = [
  {
    key: 'breast R',
    at: [
      [2, 2.5],
      [47, 2.4],
      [50, 2.86],
      [30, 3.06],
      [2, 2.98],
    ],
    thick: 0.13,
  },
  {
    key: 'breast L',
    at: [
      [-2, 2.5],
      [-2, 2.98],
      [-30, 3.06],
      [-50, 2.86],
      [-47, 2.4],
    ],
    thick: 0.13,
  },
  {
    key: 'prow',
    at: [
      [-30, 2.1],
      [30, 2.1],
      [45, 2.35],
      [4, 2.45],
      [-4, 2.45],
      [-45, 2.35],
    ],
    thick: 0.12,
  },
];
/** What is left of them where they were bolted: torn points round the hollow. */
export const STUBS: readonly Outline[] = [
  [
    [43, 2.42],
    [50, 2.4],
    [50, 2.6],
    [46, 2.56],
  ],
  [
    [47, 2.68],
    [51, 2.64],
    [51, 2.87],
    [44, 2.89],
  ],
  [
    [-51, 2.87],
    [-51, 2.7],
    [-47, 2.74],
    [-43, 2.88],
  ],
  [
    [-50, 2.62],
    [-50, 2.4],
    [-40, 2.42],
    [-46, 2.5],
  ],
  [
    [-32, 2.1],
    [30, 2.1],
    [38, 2.22],
    [22, 2.2],
    [10, 2.29],
    [-3, 2.18],
    [-20, 2.26],
  ],
  [
    [24, 3.05],
    [31, 3.06],
    [46, 2.9],
    [36, 2.93],
    [29, 2.88],
  ],
  [
    [-31, 3.06],
    [-20, 3.03],
    [-27, 2.9],
    [-38, 2.95],
  ],
];

/** The plates that stay: `mirror` has its twin on the left; `pale` a stripe's colour, `dark` the grey. */
export const PLATES: readonly { at: Outline; thick: number; mirror?: boolean; dark?: boolean }[] = [
  // The flank's skirt, the yoke round the neck, the corners behind, under the reactor.
  {
    at: [
      [55, 2.12],
      [122, 2.12],
      [126, 2.5],
      [54, 2.5],
    ],
    thick: 0.075,
    mirror: true,
  },
  {
    at: [
      [36, 3.12],
      [100, 3.1],
      [150, 3.12],
      [146, 3.31],
      [100, 3.33],
      [44, 3.31],
    ],
    thick: 0.08,
    mirror: true,
    dark: true,
  },
  {
    at: [
      [130, 2.1],
      [149, 2.06],
      [147, 2.5],
      [130, 2.52],
    ],
    thick: 0.09,
    mirror: true,
  },
  {
    at: [
      [154, 1.98],
      [206, 1.98],
      [204, 2.1],
      [156, 2.1],
    ],
    thick: 0.08,
    dark: true,
  },
];
/** The vent's flap and the red-hot louvres under it. */
export const FLAP: Outline = [
  [127, 2.58],
  [152, 2.58],
  [152, 3.05],
  [127, 3.05],
];
export const LOUVRES = { deg: 140, from: 2.63, to: 3, n: 5, wide: 0.3 } as const;

/** The reactor behind: its housing (radius, metres out), its burning dish, its vanes; the stacks. */
export const REACTOR = {
  at: [0, 2.62, 0.6],
  housing: [
    [0.47, 0],
    [0.49, 0.2],
    [0.49, 0.28],
    [0.45, 0.34],
    [0.39, 0.34],
    [0.36, 0.28],
    [0.36, 0.1],
  ],
  dish: [
    [0.37, 0.14],
    [0.27, 0.19],
    [0.15, 0.23],
    [0.05, 0.25],
  ],
  vanes: 6,
  cells: 12,
} as const;
export const STACK = { at: [0.4, 3.2, 0.6], way: [0, 0.97, 0.22], r: 0.085, long: 0.54 } as const;
/** The reactor bare in the chest: its middle, its dome, the ribs left round it. */
export const CHEST = {
  at: [0, 2.62, -0.53],
  dome: [
    [0.31, 0],
    [0.3, 0.09],
    [0.23, 0.18],
    [0.12, 0.23],
    [0.03, 0.245],
  ],
  collar: [
    [0.4, -0.05],
    [0.42, 0.05],
    [0.37, 0.1],
    [0.32, 0.08],
    [0.31, -0.04],
  ],
} as const;

/** The head, a turret sunk between the shoulders. */
export const HEAD: Barrel = {
  at: [0, 0, -0.42],
  dir: [0, 1, 0],
  front: [0, 0, -1],
  square: 2.7,
  stations: [
    [3.02, 0.27, 0.3, 0.26],
    [3.16, 0.31, 0.39, 0.3],
    [3.3, 0.29, 0.37, 0.3],
    [3.42, 0.24, 0.27, 0.27],
    [3.5, 0.12, 0.12, 0.15],
  ],
};
/** Its brow over the slit and its jaw under it, the slit between them. */
export const BROW: Outline = [
  [-68, 3.335],
  [68, 3.335],
  [60, 3.45],
  [-60, 3.45],
];
export const JAW: Outline = [
  [-60, 3.08],
  [60, 3.08],
  [66, 3.26],
  [-66, 3.26],
];
export const SLIT = { deg: 46, from: 3.275, to: 3.32 } as const;

/** A missile rack, the right one: its box from behind to its mouths, its tubes, its door. */
export const RACK = {
  at: [0.72, 3.7, 0.46],
  /** Half its width and height, metres along it. */
  box: [
    [0.13, 0.13, 0],
    [0.18, 0.2, 0.06],
    [0.235, 0.265, 0.3],
    [0.235, 0.265, 0.83],
    [0.225, 0.255, 0.86],
  ],
  tubes: [
    [-0.1, 0.15],
    [0.1, 0.15],
    [-0.1, -0.02],
    [0.1, -0.02],
    [-0.1, -0.19],
    [0.1, -0.19],
  ],
  r: 0.072,
  door: [0.42, 0.5],
} as const;

/** The hip block under the turret ring. */
export const PELVIS: Barrel = {
  at: [0, 0, 0.05],
  dir: [0, 1, 0],
  front: [0, 0, -1],
  square: 2.8,
  stations: [
    [1.3, 0.2, 0.2, 0.22],
    [1.44, 0.32, 0.36, 0.34],
    [1.62, 0.36, 0.42, 0.4],
    [1.8, 0.34, 0.38, 0.36],
  ] as Station[],
};
export const CROTCH: Outline = [
  [-28, 1.36],
  [28, 1.36],
  [48, 1.52],
  [48, 1.74],
  [-48, 1.74],
  [-48, 1.52],
];
