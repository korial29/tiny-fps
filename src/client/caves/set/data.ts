// Pieces set by hand where the level needs them (the user, 2026-12-28): rock round the fall and on the first
// passage's corners, the nest's eggs, webs and cocoons, and the lost squad's camp in it. Drawn only; metres.
import type { Vec3 } from '../../mesh';

/** A hewn rock let in a wall: its middle, half its width, its height, and how mossy (0 to 1). */
export type Set = readonly [x: number, y: number, z: number, r: number, h: number, green: number];

/** Round the fall: over its hollow's mouth, down its sides, two that part it, and its foot. */
export const FALL_ROCKS: readonly Set[] = [
  [-27, 9.7, -25.6, 0.9, 1.1, 0.3],
  [-27.1, 9.6, -24.5, 0.8, 1.2, 0.1],
  [-27, 7.9, -26.5, 0.75, 1.9, 0.4],
  [-27.1, 8, -23.8, 0.75, 1.7, 0.5],
  [-27, 6.9, -25.9, 0.5, 0.8, 0.6],
  [-26.9, 6.2, -24.2, 0.55, 1.1, 0.5],
  [-26.95, 5.2, -26.3, 0.6, 1.2, 0.3],
  [-26.85, 4.3, -25, 0.42, 0.7, 0.7],
  [-27, 3.4, -24, 0.65, 1.3, 0.4],
  [-26.9, 2.7, -26.3, 0.6, 1.4, 0.6],
  [-26.8, 1.9, -25.5, 0.4, 0.7, 0.5],
  [-26.8, 0.1, -26.7, 0.7, 1.5, 0.5],
  [-26.8, 0, -23.7, 0.75, 1.2, 0.6],
  [-26.35, 0, -26, 0.42, 0.75, 0.5],
  [-26.45, 0, -24.5, 0.46, 0.62, 0.6],
  [-26.4, 0, -25.3, 0.36, 0.5, 0.3],
];

/** The corner where the chasm's way comes into the first passage, and the wall across from it. */
export const BEND_ROCKS: readonly Set[] = [
  [-3.3, -0.2, 44.75, 0.55, 0.9, 0.5],
  [-2.95, 0.5, 44.95, 0.4, 0.9, 0.2],
  [-3.2, 1.2, 44.9, 0.5, 0.9, 0.5],
  [-2.8, 2, 45, 0.36, 1, 0.1],
  [-2.8, 2.8, 45, 0.48, 0.8, 0.5],
  [-2.2, 3.35, 45.1, 0.42, 0.7, 0.2],
  [-1.6, 3.6, 45, 0.55, 0.6, 0.6],
  [-0.9, 3.3, 44.8, 0.36, 0.7, 0.3],
  [-7, 0, 47.4, 0.6, 0.8, 0.4],
  [-5.4, 0.1, 48.2, 0.36, 0.7, 0.5],
  [-4.4, -0.1, 48.9, 0.45, 0.6, 0.3],
];

/** About where the eggs stand, at the foot of the nearest wall, and how many. */
export const EGGS: readonly (readonly [at: Vec3, n: number])[] = [
  [[5.4, 17, 7], 5],
  [[4, 17, -6.4], 5],
  [[-8.4, 17, -6.6], 6],
  [[-12.6, 17, 1], 5],
  [[-10, 17, 10], 6],
  [[-5, 17, -0.2], 4],
  [[-4.6, 17, -3.8], 3],
];
export const EGG = { h: [0.42, 0.3], slit: [1.9, 0.9, 0.2], deep: [1.1, 0.24, 0.04] } as const;

/** The great webs over his head: the middle, the way across, how wide their rounds go. No thread under LOW. */
export const WEBS: readonly { at: Vec3; to: Vec3; r: number }[] = [
  { at: [-6.9, 21.5, 0.4], to: [0.75, 0, 0.66], r: 1.7 },
  { at: [-0.6, 21.7, 2.2], to: [1, 0, -0.1], r: 1.8 },
  { at: [-5.4, 21.6, 6.6], to: [-0.3, 0, 1], r: 1.8 },
  { at: [2.6, 21, -4.6], to: [0.7, 0, -0.7], r: 1.5 },
  { at: [-10.6, 20.9, 4.6], to: [0.3, 0, 1], r: 1.4 },
];
export const LOW = 19.7;

/** What the spiders hung up to keep, under the roof: x, z, its length. */
export const COCOONS: readonly (readonly [x: number, z: number, long: number])[] = [
  [-7.4, 4.8, 1.8],
  [-6.6, 5.6, 1.3],
  [0.6, -1.2, 1.9],
  [1.5, -0.6, 1.4],
  [-1.6, 6.4, 1.7],
  [-8.4, 0.6, 1.6],
  [-10.6, 2.2, 1.2],
];

/** The squad's camp: its middle and the way it looks. */
export const CAMP = { at: [-6, 17, 10] as Vec3, yaw: 0.35 };

/** The dead man's lantern, still lit, by the second weapon (CAVES_PLACES.finds): on the floor by the pinch's wall. */
export const LANTERN = { at: [14.4, 3.25, 11.9] as Vec3, yaw: 0.6 };
