import { unit } from '../mesh';
import type { Vec3 } from '../mesh';

/** The arena is x 0..W, z 0..Z, its middle C. */
export const [W, Z] = [160, 280];
export const C: Vec3 = [80, 0, 140];
/** The point the Earth is placed from, SKY m off: the eye, in render.ts. */
export const HEAVENS = C;
/**
 * Radius of the star dome and the Earth's distance, metres: past the crater wall (drawn to 1.65
 * of the bound) and, at most 360 m more from a spot on the bound, inside the far clip (FAR).
 */
export const SKY = 800;
/** The relief is drawn to this share of the bound, where the wall's far side is down on the plain: it hides the rest. */
export const OUT = 1.65;
/** Toward the Earth. */
export const EARTH = unit([0.3, 0.62, -0.75]);
