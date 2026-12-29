// Where the rock's floor is grass: what its vertices carry of it, the shader (glsl.ts) doing the grass and its edge.
import type { Vec3 } from '../../mesh';
import { LAWNS, type Lawn } from '../dress/lawn.data';
import { LAWN } from './data';

/** How far in a lawn the floor at p is: 0 out of all, 0.5 on a round's edge, 1 well inside; on its own floor alone. */
export const lawnOf = ([x, y, z]: Vec3, lawns: readonly Lawn[] = LAWNS): number =>
  lawns.reduce(
    (k, { at, r }) =>
      Math.abs(y - at[1]) > 2.5
        ? k
        : Math.max(k, Math.min(1, 0.5 + (r - Math.hypot(x - at[0], z - at[2])) / (2 * LAWN.edge))),
    0,
  );
