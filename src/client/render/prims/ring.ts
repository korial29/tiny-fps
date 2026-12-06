import type { Vec3 } from '../../mesh';

/**
 * A flat ring between two closed outlines of the same points count (each outline's first point
 * repeated as its last): its quads `inner[i] inner[i+1] outer[i+1] outer[i]`, one per step.
 */
export const ringQuads = (inner: Vec3[], outer: Vec3[], quad: (q: Vec3[]) => void) => {
  for (let i = 0; i + 1 < inner.length; i++) {
    quad([inner[i], inner[i + 1], outer[i + 1], outer[i]]);
  }
};
