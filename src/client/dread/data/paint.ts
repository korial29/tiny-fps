// The Dreadnought's colours (linear): the Terran cobalt over dark iron, bare steel where it wears, hazard
// yellow, and one hot colour that only heat and the reactor have.
import type { Vec3 } from '../../mesh';

export const COBALT: Vec3 = [0.13, 0.28, 0.82];
/** The second plates: a ship's grey, so that the blue ones part from each other. */
export const SLATE: Vec3 = [0.32, 0.36, 0.43];
/** The faction's pale stripes and numbers. */
export const PALE: Vec3 = [0.62, 0.66, 0.72];
export const IRON: Vec3 = [0.125, 0.135, 0.16];
export const GUNMETAL: Vec3 = [0.21, 0.225, 0.25];
export const STEEL: Vec3 = [0.46, 0.49, 0.53];
export const RUBBER: Vec3 = [0.035, 0.036, 0.042];
export const YELLOW: Vec3 = [0.86, 0.56, 0.05];
export const BLACK: Vec3 = [0.03, 0.03, 0.034];
export const SOOT: Vec3 = [0.024, 0.021, 0.02];
export const RED: Vec3 = [0.62, 0.07, 0.04];

/** Lights (layer -2): the reactor from its middle to its rim, what is red-hot, its eye; and each when it is out. */
export const HOT: readonly Vec3[] = [
  [2.2, 1.75, 1.05],
  [2, 0.92, 0.2],
  [1.5, 0.34, 0.04],
];
export const GLOWING: Vec3 = [1.7, 0.42, 0.06];
export const EYE: Vec3 = [0.5, 1.5, 1.9];
export const OUT: Vec3 = [0.035, 0.032, 0.034];

/** How much of a chipped edge is bare, how coarse the chips and the grime are (a metre), how dark the grime. */
export const WEAR = { bare: 0.46, chip: 11, grime: 2.3, dark: 0.22 } as const;
/** Its old burns, whole; and what the fight has done to it in CORE: a middle and a radius each. */
export const SCORCHED: readonly (readonly [number, number, number, number])[] = [
  [0.95, 2.35, -0.55, 0.3],
  [-1.5, 2.75, -0.3, 0.26],
  [0.7, 0.75, -0.35, 0.24],
  [-0.62, 0.5, -0.3, 0.22],
  [1.36, 1.93, -0.45, 0.26],
  [0.4, 3.45, 0.8, 0.3],
  [-0.4, 3.45, 0.8, 0.3],
];
export const BURNT: readonly (readonly [number, number, number, number])[] = [
  [0, 2.62, -0.8, 0.95],
  [0.9, 3.2, -0.3, 0.5],
  [-1.45, 2.95, -0.2, 0.42],
  [0.95, 2.2, 0.1, 0.5],
  [-0.9, 2.3, 0.35, 0.45],
  [1.5, 2.7, 0.2, 0.36],
  [0, 2.62, 0.9, 0.75],
];
/** The light its reactor throws on what is round it: where, how far, its colour. */
export const SPILL = [
  { at: [0, 2.62, 1], r: 0.85, core: false },
  { at: [0, 2.62, -0.75], r: 0.75, core: true },
] as const;
export const WARM: Vec3 = [1.1, 0.34, 0.06];
