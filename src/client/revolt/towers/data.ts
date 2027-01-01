// The towers round the insurgent city and over it (the user, 2027-01-01: "Highline, but seen from below"):
// Highline's families, its glass over dark spandrels every 4 m, its concrete with slabs, its granite podiums,
// its crowns of a dark frieze, brackets and a pale cornice, on curved plans. Metres.
import type { Rgb } from '../kit';

export type Face = 'glass' | 'concrete' | 'ribbon';
export interface Tower {
  /** The plan at its foot: [x0, x1, z0, z1], its street faces on its box's (shared/revolt/data.ts FAR). */
  at: readonly [number, number, number, number];
  top: number;
  face: Face;
  /** Its corners' radius over the podium. */
  r: number;
  /** Where it steps in: [from this height, by this much]. */
  steps?: readonly (readonly [number, number])[];
  /** Its roof's edge: Highline's two teams', a cap of the skyline's, or the pale cornice alone. */
  trim?: 'red' | 'blue' | 'orange' | 'teal';
  /** The share of its windows lit, cool or warm. */
  lit: number;
  cool?: boolean;
  /** Storeys on fire. */
  fire?: readonly number[];
  /** A mast on its roof, this high. */
  mast?: number;
  fins?: boolean;
}

export const STOREY = 4;
/** The granite foot's height, as Highline's. */
export const PODIUM = 4;
/** A dark band every storey: half its height, how proud it stands. */
export const BAND = { half: 0.4, proud: 0.09 };
export const SLAB = { half: 0.16, proud: 0.22 };
export const FIN = { pitch: 4, half: 0.06, deep: 0.34 };
export const PIER = { pitch: 4, r: 0.34 };
export const CROWN = { frieze: 0.9, cornice: 0.6, proud: 0.5, bracket: 1.5 };

export const WARM: Rgb = [0.78, 0.47, 0.2];
export const COOL: Rgb = [0.34, 0.5, 0.62];
export const FLAME: Rgb = [2.2, 0.72, 0.12];
export const TRIMS: Record<NonNullable<Tower['trim']>, Rgb> = {
  red: [1.5, 0.1, 0.1],
  blue: [0.1, 0.45, 1.6],
  orange: [1.4, 0.5, 0.1],
  teal: [0.1, 0.9, 0.85],
};

export const TOWERS: Tower[] = [
  // Behind the garrison.
  { at: [-20, 20, 44, 70], top: 52, face: 'glass', r: 7, lit: 0.3, trim: 'orange' },
  { at: [-66, -20, 27, 60], top: 44, face: 'concrete', r: 3, lit: 0.34, steps: [[28, 2]] },
  { at: [20, 62, 27, 60], top: 60, face: 'glass', r: 9, lit: 0.26, fins: true, trim: 'blue' },
  // The avenue's west side: red's tower, the tallest there, over the shops; a concrete one; a round one.
  {
    at: [-70, -44, -19.5, 3],
    top: 72,
    face: 'glass',
    r: 5,
    lit: 0.3,
    steps: [
      [24, 1.6],
      [52, 2],
    ],
    trim: 'red',
    fins: true,
    fire: [5, 6],
    mast: 16,
  },
  { at: [-66, -44, 3, 27], top: 58, face: 'concrete', r: 4, lit: 0.36, steps: [[36, 2.5]] },
  // At the avenue's end, its rounded corner the vista.
  {
    at: [-64, -32, -66, -19.5],
    top: 64,
    face: 'glass',
    r: 9,
    lit: 0.34,
    cool: true,
    steps: [[40, 2.5]],
    trim: 'teal',
    mast: 12,
  },
  { at: [-32, 4, -68, -41], top: 46, face: 'concrete', r: 5, lit: 0.34, fire: [7] },
  { at: [4, 32, -70, -41], top: 68, face: 'glass', r: 8, lit: 0.3, fins: true, steps: [[44, 3]] },
  // The east: blue's tower among them.
  { at: [32, 66, -66, -19.5], top: 56, face: 'concrete', r: 6, lit: 0.3, mast: 10 },
  { at: [44, 68, -19.5, 4], top: 48, face: 'ribbon', r: 7, lit: 0.34, cool: true, trim: 'blue' },
  { at: [44, 70, 4, 27], top: 62, face: 'glass', r: 6, lit: 0.28, steps: [[34, 2]], trim: 'blue' },
  // The skyline behind them, seen between and over them.
  { at: [-104, -80, -10, 16], top: 104, face: 'ribbon', r: 10, lit: 0.4, trim: 'orange' },
  { at: [-52, -28, -116, -88], top: 118, face: 'glass', r: 11, lit: 0.42, cool: true, mast: 22 },
  { at: [18, 46, -120, -92], top: 98, face: 'ribbon', r: 9, lit: 0.42, trim: 'teal' },
  { at: [84, 112, -40, -10], top: 110, face: 'glass', r: 10, lit: 0.4, trim: 'red', mast: 20 },
  { at: [80, 104, 24, 50], top: 88, face: 'concrete', r: 6, lit: 0.4 },
  { at: [-100, -76, 40, 68], top: 92, face: 'glass', r: 9, lit: 0.4, cool: true },
  // The low blocks between the station's dens and the towers.
  { at: [-32, -26, -41, -31], top: 12, face: 'concrete', r: 1.2, lit: 0.4 },
  { at: [26, 32, -41, -31], top: 12, face: 'concrete', r: 1.2, lit: 0.3 },
];

/** The leader's: the tallest, over his hall (shared/revolt/data.ts HALL), its top seen from everywhere. */
export const LEADER: Tower = {
  at: [-8.4, 8.4, -19.4, -6.6],
  top: 96,
  face: 'glass',
  r: 4.5,
  lit: 0.24,
  steps: [
    [36, 0.9],
    [68, 1.2],
  ],
  trim: 'orange',
  fins: true,
  fire: [9],
  mast: 18,
};

/**
 * What Highline runs on, out of reach over the streets: its teal plate viaduct from red's tower to the
 * leader's, platforms hung off the towers with their teams' edges, footbridges.
 */
export const VIADUCT = { x0: -45, x1: -7, z: -12, half: 0.45, y0: 27, y1: 33 };
export const LEDGES: readonly {
  at: readonly [number, number, number, number];
  y: number;
  trim: NonNullable<Tower['trim']>;
}[] = [
  { at: [-45, -38.5, -8, -1], y: 24, trim: 'red' },
  { at: [-45, -40, 8, 17], y: 30, trim: 'orange' },
  { at: [-36, -29, -24, -18], y: 21, trim: 'teal' },
  { at: [39, 45, 8, 16], y: 26, trim: 'blue' },
  { at: [7.5, 12.5, -16, -9], y: 34, trim: 'blue' },
  { at: [-12.5, -7.5, -17, -9.5], y: 46, trim: 'red' },
  { at: [-13, -5, 40, 45], y: 24, trim: 'orange' },
];
/** Footbridges high up: [from, to] and the trim of their rails. */
export const SPANS: readonly {
  a: readonly [number, number, number];
  b: readonly [number, number, number];
  trim: NonNullable<Tower['trim']>;
}[] = [
  { a: [8, 42, -12], b: [45, 42, -8], trim: 'blue' },
  { a: [-45, 38, 14], b: [-21, 38, 33], trim: 'red' },
  { a: [-10, 36, -42], b: [-4, 36, -19], trim: 'teal' },
];
/** Banners down the faces, red's and blue's: the middle of its top, its width and drop, the way it faces (x or z, and its sign). */
export const BANNERS: readonly {
  at: readonly [number, number, number];
  w: number;
  h: number;
  face: readonly [0 | 2, 1 | -1];
  team: 0 | 1;
}[] = [
  { at: [-44, 22, -14.5], w: 3, h: 12, face: [0, 1], team: 0 },
  { at: [44, 30, 18], w: 3.4, h: 15, face: [0, -1], team: 1 },
  { at: [-26, 30, -41], w: 3, h: 13, face: [2, 1], team: 0 },
];
