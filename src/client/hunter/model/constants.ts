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

/**
 * The dreadlocks (the user, 2026-11-24, after a reference picture): separate locks rooted under
 * the shell's rim from each temple round to the nape, each falling on its own, of its own
 * length, with bronze rings. [degrees round the head from the side to the back, length, reach
 * out of the head, rings along it, and for those that fall over the chest, how far from the
 * middle they end].
 */
export const DREADS: [number, number, number, number[], number?][] = [
  [-10, 0.44, 0.07, [0.4, 0.52], 0.16],
  [5, 0.37, 0.08, [0.5], 0.125],
  [20, 0.47, 0.085, [0.33, 0.45, 0.72], 0.2],
  [34, 0.43, 0.09, [0.3, 0.42, 0.7]],
  [48, 0.36, 0.085, [0.5]],
  [60, 0.48, 0.07, [0.28, 0.4]],
  [71, 0.39, 0.08, [0.55, 0.68]],
  [81, 0.5, 0.06, [0.3]],
];
/** How far the front strips' ends under the belt stand out over the thighs, metres. */
export const OVER_THIGH = 0.085;
/** How far the strips' ends flare out from the belt, to the sides and to the front and back, metres. */
export const FLARE = [0.02, 0.022];
