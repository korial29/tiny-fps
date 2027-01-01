// The Jarl's great axe as numbers (axe.ts; the user, 2027-01-01: "his axe in red laser like the Dictator's guards"): a pole arm
// forged as their halberd is (guards/forge.ts, guards/pole.ts), broader. Metres: up its haft, his right fist at 0, and out on the blade's
// side. 2.2 m from the butt to the point, as the iron one it replaces.
import type { Pole } from '../../guards/pole';
import { LASER } from '../../guards/data/laser';
import { BRONZE } from './paint';

/** The middle of its weight, up from his fist. */
export const SPIN_AT = 0.62;
export const AXE: Pole = {
  trim: BRONZE,
  many: 12,
  red: 0.2,
  shaft: { from: -0.7, to: 0.9, r: 0.0205 },
  grips: [
    [-0.6, 0.12],
    [0.36, 0.84],
  ],
  rings: [
    [-0.645, 0.008],
    [0.2, 0.006],
    [0.24, 0.006],
    [0.28, 0.006],
  ],
  butt: [
    [-0.81, 0.003],
    [-0.8, 0.018],
    [-0.755, 0.031],
    [-0.7, 0.031],
    [-0.685, 0.04],
    [-0.667, 0.024],
  ],
  collars: [
    [
      [0.842, 0.022],
      [0.862, 0.041],
      [0.882, 0.028],
    ],
    [
      [0.925, 0.034],
      [0.945, 0.061],
      [0.965, 0.05],
    ],
    [
      [1.165, 0.05],
      [1.185, 0.061],
      [1.205, 0.04],
    ],
  ],
  housing: [
    [0.87, 0.026],
    [0.925, 0.03],
    [0.955, 0.049],
    [1.18, 0.049],
  ],
  slots: { at: [1.01, 1.055, 1.1], tall: 0.009, wide: 0.02, out: 0.0515 },
  point: [
    [1.195, 0.036, 0.034],
    [1.22, 0.05, 0.034],
    [1.255, 0.054, 0.027],
    [1.275, 0.05, 0.023],
    [1.32, 0.04, 0.019],
    [1.42, 0.001, 0.001],
  ],
  cup: 2,
  /** From the housing out, its beard low. */
  blade: [
    [0.04, 0.965, 0.04, 1.155],
    [0.1, 0.94, 0.095, 1.18],
    [0.17, 0.87, 0.15, 1.235],
    [0.225, 0.75, 0.185, 1.3],
    [0.262, 0.62, 0.2, 1.375],
  ],
  edge: [
    [0.27, 0.56],
    [0.4, 0.71],
    [0.475, 0.93],
    [0.46, 1.14],
    [0.36, 1.31],
    [0.2, 1.42],
  ],
  thick: 0.015,
  ground: 0.035,
  lip: { rows: [2.35, 2.9], thick: 0.022 },
  seam: [1.1, 1.4],
  hook: [
    [
      [-0.04, 1.14],
      [-0.115, 1.135],
      [-0.145, 1.165],
      [-0.2, 1.11],
      [-0.26, 1.04],
      [-0.305, 0.93],
    ],
    [
      [-0.04, 0.98],
      [-0.1, 0.985],
      [-0.13, 0.96],
      [-0.18, 0.98],
      [-0.24, 0.965],
      [-0.305, 0.93],
    ],
  ],
  horn: 2,
};

/** Its light: the halberd's own, half as broad again on a blade twice as big; its rows, 5 its edge. */
export const LIGHT: typeof LASER = {
  ...LASER,
  half: 0.0055,
  close: { ...LASER.close, wide: 0.02 },
  far: { ...LASER.far, reach: 0.19 },
  rows: [
    [2.8, 0.008, 0],
    [3.3, 0.0105, 0.3],
    [4.1, 0.0095, 0.68],
    [5, 0.0008, 1],
  ],
  line: 4.5,
};
