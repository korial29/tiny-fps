import type { Vec3 } from '../../mesh';

/**
 * The disc's six blades (metres and radians in the disc's plane, before DISC_SCALE): each runs from
 * `root` out over `reach` while turning `sweep` round the hub, as u ** `bend`; `steps` quads along
 * it per level of detail. disc.ts folds them back along this same curve.
 */
export const DISC_BLADE = { root: 0.042, reach: 0.103, sweep: 1.03, bend: 1.6, steps: [3, 6, 10] };

export const alloy: Vec3 = [0.42, 0.425, 0.405];
export const rim: Vec3 = [0.36, 0.365, 0.35];
export const X: Vec3 = [1, 0, 0];
