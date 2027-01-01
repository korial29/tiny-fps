// The ambient tints of the insurgent city's surfaces (Brush.tint), by night. One colour, one meaning, for
// the eye to read where to go with no marker (docs/UPRISING.md): planks and crates are climbed, pale roofs
// are walked, the dark houses round the city are its end.
import type { Vec3 } from './data';

export const TINT = {
  street: [0.5, 0.52, 0.58] as Vec3,
  terrace: [0.74, 0.7, 0.64] as Vec3,
  /** The quarters' walls: ochre render to the west, brick to the north, raw concrete to the east. */
  west: [1.05, 0.82, 0.58] as Vec3,
  north: [0.95, 0.6, 0.48] as Vec3,
  east: [0.78, 0.82, 0.88] as Vec3,
  /** The houses that close the city, and its garrison. */
  far: [0.34, 0.37, 0.46] as Vec3,
  base: [0.6, 0.66, 0.62] as Vec3,
  /** The leader's hall. */
  hall: [1.15, 1.1, 1] as Vec3,
  /** What is climbed. */
  plank: [1.25, 0.98, 0.62] as Vec3,
  /** Barricades, containers, masts and the crane. */
  scrap: [0.46, 0.2, 0.12] as Vec3,
  mast: [0.62, 0.2, 0.16] as Vec3,
  crane: [1.1, 0.78, 0.2] as Vec3,
  awning: [0.72, 0.3, 0.24] as Vec3,
};
