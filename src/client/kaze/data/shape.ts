// Kazehime's figure in numbers (docs/KAZEHIME.md): 3 m from the shreds of her hem to her crest, floating, facing
// -z. Metres from the body's place, y up, as she hangs at rest; `_R` is her own right (x over 0).
import type { Vec3 } from '../../mesh';

/** A row of her body or her robe: its height, half its width, its reach ahead of and behind its middle, the middle's z. */
export type Row = readonly [y: number, side: number, ahead: number, behind: number, z: number];

/** The robe over her trunk, from the hips up to the neck. */
export const TRUNK: readonly Row[] = [
  [1.3, 0.262, 0.2, 0.2, 0.01],
  [1.42, 0.25, 0.19, 0.192, 0.008],
  [1.54, 0.235, 0.178, 0.182, 0.004],
  [1.66, 0.205, 0.158, 0.16, 0],
  [1.78, 0.2, 0.152, 0.15, 0],
  [1.9, 0.22, 0.158, 0.15, 0.002],
  [2.02, 0.252, 0.162, 0.158, 0.008],
  [2.13, 0.27, 0.15, 0.158, 0.014],
  [2.215, 0.248, 0.124, 0.142, 0.02],
  [2.285, 0.165, 0.098, 0.116, 0.026],
  [2.345, 0.088, 0.078, 0.088, 0.026],
  [2.39, 0.073, 0.068, 0.078, 0.026],
];

/** The robe's skirts, from under the sash to the hem: they widen, and the wind draws the hem back. */
export const SKIRT: readonly Row[] = [
  [1.64, 0.208, 0.164, 0.17, 0],
  [1.42, 0.268, 0.212, 0.214, 0.008],
  [1.18, 0.312, 0.255, 0.262, 0.02],
  [0.92, 0.352, 0.292, 0.31, 0.04],
  [0.66, 0.398, 0.316, 0.36, 0.085],
  [0.4, 0.448, 0.326, 0.41, 0.15],
  [0.16, 0.5, 0.328, 0.46, 0.235],
  [-0.05, 0.54, 0.326, 0.5, 0.31],
];

/** The six panels of her outer robe: the way each hangs, degrees from ahead to her right, half as wide in degrees at the sash and at the hem, and the height of its longest shred. */
export const PANELS: readonly { deg: number; half: readonly [number, number]; end: number }[] = [
  { deg: 47, half: [31, 32], end: -0.02 },
  { deg: 103, half: [34, 34], end: 0.08 },
  { deg: 158, half: [32, 30], end: 0 },
];
/** A panel's joints, heights: under the sash, then down it. */
export const PANEL_AT = [1.46, 1, 0.54] as const;

/** Her head: the skull's middle; the mask's rows: height, half width, how far ahead of the middle it stands. */
export const HEAD_AT: Vec3 = [0, 2.6, 0.005];
export const MASK: readonly (readonly [y: number, side: number, ahead: number])[] = [
  [2.418, 0.022, 0.112],
  [2.43, 0.046, 0.127],
  [2.455, 0.07, 0.137],
  [2.49, 0.091, 0.141],
  [2.53, 0.108, 0.142],
  [2.58, 0.119, 0.143],
  [2.63, 0.124, 0.145],
  [2.68, 0.124, 0.147],
  [2.73, 0.119, 0.142],
  [2.78, 0.106, 0.127],
];
/** Her eyes on the mask: half the way between them, their height, half the width of one and half its opening. */
export const EYE = { x: 0.05, y: 2.608, half: 0.03, open: 0.0085, rise: 0.007 } as const;
export const MOUTH = { y: 2.495, half: 0.021 } as const;

/** The great circle behind her: its middle, and the radii of its rope, its inner hoop, its charms' feet and tips. */
export const CIRCLE = {
  at: [0, 2.08, 0.6] as Vec3,
  rope: 1.02,
  hoop: 0.79,
  charm: [1.05, 1.47],
  charms: 14,
  gusts: 6,
} as const;

/** A fan: its leaves, the angle all of them span wide open (degrees), from its pivot to where the paper starts, to its edge, and its ribs' tail. */
export const FAN = { leaves: 12, span: 152, paper: 0.21, long: 0.68, tail: 0.045 } as const;
/** The way the right fan's face looks at rest; along it is the grip's axis (joints.ts GRASP). */
export const FAN_FACE: Vec3 = [0.1, -0.21, -0.97];
