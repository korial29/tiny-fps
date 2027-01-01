// The Jarl's trophies as numbers (trophies.ts), on his body as he is sculpted. Metres, radians.
import type { Vec3 } from '../../mesh';

/** A skull: its middle, its size against a man's, its turns (x, y, z), how far behind it its plate is. */
export interface Trophy {
  at: Vec3;
  k: number;
  turns: Vec3;
  back: number;
}
/** The one on his left shoulder, and the one on his belt. */
export const TROPHIES: Trophy[] = [
  { at: [-0.575, 2.135, -0.1], k: 1.35, turns: [0.05, 0.75, 0.16], back: 0.1 },
  { at: [0, 1.395, -0.245], k: 0.64, turns: [-0.06, 0, 0], back: 0.05 },
];
