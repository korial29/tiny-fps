// The cars' numbers (client/revolt/cars/): paints, and what a model has that its boxes do not say
// (shared/revolt/cars.ts SHAPES). Metres, in the car's frame: the nose to -z, x to its left hand's other side, y up.
import type { Model } from '../../../shared/revolt/cars';
import { PAINT } from '../../city/data';
import type { Rgb } from '../kit';

/** Highline's own traffic's: taxi yellow, white, black, red, blue, grey. */
export const PAINTS: readonly Rgb[] = [
  ...(PAINT as unknown as readonly Rgb[]),
  [0.1, 0.115, 0.055],
];
export const GLASS: Rgb = [0.016, 0.022, 0.03];
export const RUBBER: Rgb = [0.022, 0.022, 0.024];
export const TRIM: Rgb = [0.03, 0.03, 0.033];
export const ALLOY: Rgb = [0.42, 0.43, 0.45];
export const SEAT: Rgb = [0.11, 0.1, 0.095];
export const LAMP_ON: Rgb = [1.9, 1.7, 1.25];
export const TAIL: Rgb = [0.32, 0.014, 0.012];
export const TAIL_ON: Rgb = [1.5, 0.09, 0.05];
export const ORANGE: Rgb = [1.4, 0.55, 0.08];
/** What a fire leaves: soot, rust, ash. */
export const SOOT: Rgb = [0.02, 0.018, 0.017];
export const RUST: Rgb = [0.24, 0.1, 0.045];
export const ASH: Rgb = [0.2, 0.19, 0.18];

/** The greenhouse's foot (b0 to b1 along the car), the nose's and the tail's heights, the wheels: radius, axles from each end; where its pillars stand along it. */
export interface Look {
  b0: number;
  b1: number;
  nose: number;
  tail: number;
  wheel: number;
  front: number;
  rear: number;
  pillars: readonly number[];
  doors: readonly (readonly [number, number])[];
}
export const LOOKS: Record<Exclude<Model, 'bus'>, Look> = {
  sedan: {
    b0: -1.3,
    b1: 1.88,
    nose: 0.66,
    tail: 0.86,
    wheel: 0.33,
    front: 0.84,
    rear: 0.96,
    pillars: [0.18, 1.12],
    doors: [
      [-0.92, 0.2],
      [0.24, 1.12],
    ],
  },
  hatch: {
    b0: -1.18,
    b1: 1.86,
    nose: 0.7,
    tail: 0.92,
    wheel: 0.32,
    front: 0.72,
    rear: 0.62,
    pillars: [0.3, 1.18],
    doors: [[-0.82, 0.32]],
  },
  suv: {
    b0: -1.28,
    b1: 2.24,
    nose: 0.84,
    tail: 1.04,
    wheel: 0.38,
    front: 0.86,
    rear: 0.88,
    pillars: [0.14, 1.12],
    doors: [
      [-0.9, 0.16],
      [0.2, 1.08],
    ],
  },
  van: {
    b0: -2.05,
    b1: 2.46,
    nose: 0.86,
    tail: 1.1,
    wheel: 0.35,
    front: 0.8,
    rear: 1.02,
    pillars: [-0.42, 2.3],
    doors: [[-1.5, -0.44]],
  },
};
/** The side's lowest edge, the wheel arch's play round its tyre, the roof rail's height and the sill's, and how far the roof stands in of the foot. */
export const SILL = 0.21;
export const ARCH = 0.065;
export const LEAN_IN = 0.17;
export const TYRE = 0.21;
