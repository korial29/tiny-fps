// What shows each side's base in the insurgent city, drawn only (bases.ts): what stands is in shared/revolt/bases.ts.
import type { Vec3 } from '../../mesh';
import type { Rgb } from '../kit';

const [N, W, E] = [0, Math.PI / 2, -Math.PI / 2];

export interface Hung {
  /** The middle of the cloth's top, the way it faces, its size, and how far behind it the wall is. */
  top: Vec3;
  yaw: number;
  width: number;
  height: number;
  reach: number;
}
/** The banners: a great one behind the flag on the tower's foot, and where the other side comes from. */
export const HUNG: readonly [Hung[], Hung[]] = [
  [
    { top: [-43.72, 8.4, -1.9], yaw: E, width: 2.9, height: 5.4, reach: 0.28 },
    { top: [-37.8, 5, -5.7], yaw: E, width: 1.3, height: 2.7, reach: 0.2 },
    { top: [-37.8, 5, 7.2], yaw: E, width: 1.3, height: 2.7, reach: 0.2 },
  ],
  [
    { top: [43.72, 8.4, 8.6], yaw: W, width: 2.9, height: 5.4, reach: 0.28 },
    { top: [36.8, 3.1, 15.2], yaw: W, width: 1.2, height: 2.4, reach: 0.2 },
    { top: [39.8, 3.1, 13.8], yaw: N, width: 1.1, height: 2, reach: 0.2 },
  ],
];
/** The way each plinth's emblem faces: who comes in. */
export const FACING = [E, W] as const;
/** An emblem's half width, metres, and the share of its colours it and the banners glow at by night. */
export const EMBLEM = { scale: 0.62, glow: 0.34 };

/** A side's enamel, its light and what that light throws round it. */
export const SIDES: readonly { enamel: Rgb; light: Rgb; color: Vec3 }[] = [
  { enamel: [0.42, 0.03, 0.025], light: [2.6, 0.34, 0.22], color: [2.1, 0.3, 0.2] },
  { enamel: [0.03, 0.07, 0.34], light: [0.3, 0.75, 2.8], color: [0.28, 0.6, 2.2] },
];
/** The flag's stand: a low steel dish with a band of the side's enamel and a ring of light in its rim. */
export const DISH = { r: 1.25, h: 0.055, band: 0.84, ring: 1.08, sides: 48 };
/** How far a base's own light carries: from the dish, and from the lamp over the great banner. */
export const GLOWS = { dish: { up: 0.5, range: 6.5 }, lamp: { up: 0.5, out: 0.9, range: 9 } };
export const CONCRETE: Rgb = [0.3, 0.3, 0.29];
/** The sheets over the west court's street: each cloth's colour, its stripes', and the metres between two. */
export const LINEN: readonly { rgb: Rgb; stripe?: Rgb; per: number }[] = [
  { rgb: [0.46, 0.44, 0.38], per: 1 },
  { rgb: [0.4, 0.4, 0.38], stripe: [0.12, 0.17, 0.27], per: 0.34 },
  { rgb: [0.3, 0.2, 0.12], per: 1 },
  { rgb: [0.44, 0.41, 0.33], stripe: [0.3, 0.1, 0.07], per: 0.5 },
];
export const SACKING: Rgb = [0.22, 0.175, 0.11];
