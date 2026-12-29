// The Hyoko's ship in numbers: a slender lacquered hull drawn out to a long nose, under a temple's sweeping roof with
// turned-up corners; four gilt rings carried by two gate beams, on skis. Metres; model space as in ../data.ts.
import type { Vec3 } from '../../../mesh';

/** Its hull from the stern to the nose: z, half its flat bottom, half its waist, the bottom's y, the waist's, the wall's top and half its width there. */
export const HULL = [
  [4.6, 1.3, 1.62, 1.0, 1.75, 3.2, 1.42],
  [2, 1.3, 1.66, 0.98, 1.75, 3.2, 1.42],
  [-0.6, 1.2, 1.55, 1.0, 1.78, 3.16, 1.34],
  [-2.8, 0.86, 1.2, 1.12, 1.84, 2.95, 0.98],
  [-4.6, 0.44, 0.66, 1.38, 1.9, 2.55, 0.48],
  [-6, 0.15, 0.24, 1.66, 1.9, 2.18, 0.16],
  [-6.7, 0.02, 0.035, 1.84, 1.88, 1.93, 0.02],
] as const;
export const NOSE_Z = -6.7;

/**
 * The roof: from z0 to z1, half its width at the eaves, their height and the ridge's; how far its corners reach out
 * and rise past the middle's; how it hollows; its thickness, its tiles' ribs a side.
 */
export const ROOF = {
  z0: 5.2,
  z1: -3.3,
  w: 2.1,
  eave: 3.12,
  ridge: 4.02,
  reach: 0.34,
  lift: 0.52,
  hollow: 1.75,
  thick: 0.09,
  ribs: 18,
} as const;
/** The hood over the pilot, the same shape, small. */
export const HOOD = {
  z0: -2.7,
  z1: -5.35,
  w: 1.02,
  eave: 2.8,
  ridge: 3.36,
  reach: 0.1,
  lift: 0.26,
  hollow: 1.6,
  thick: 0.06,
  ribs: 8,
} as const;

/** The rings: their centres on the right, outer and inner radius, height, forward tilt. */
export const RINGS: readonly Vec3[] = [
  [3.16, 2.34, -2.9],
  [3.16, 2.34, 3.55],
];
export const RING = { r: 1.06, in: 0.9, h: 0.46, tilt: 0.12, blades: 9 } as const;
/** The skis. */
export const SKI = { x: 1.5, w: 0.2 } as const;
