// The ship's leaving in numbers (docs/CAVES.md "The way out"): its ramp, its engines, its way over the trees.
// Seconds into the scene `leave`; metres from where it stood, radians added to its berth's.
import type { Key } from '../cast/track';

/** The rotors' turns a second: as it waits, then at full power, reached after `up` seconds. */
export const SPIN = { idle: 1.7, full: 6.5, up: 1.6 } as const;
/** The ramp: 1 its lip on the ground, 0 shut. */
export const RAMP_SHUTS: readonly Key[] = [
  [0.2, 1],
  [0.9, 0.55],
  [1.5, 0],
];
/** Where it is, x, y, z: off its skids once the ramp is shut, up, then away. Its last key is past the scene's end. */
export const WAY: readonly Key[] = [
  [1.3, 0, 0, 0],
  [1.9, 0, 0.7, 0],
  [2.8, 0.8, 5.5, 0.8],
  [3.7, 2.2, 12.5, 8],
  [4.6, 1.6, 20, 30],
  [6, -3, 30, 78],
];
/** How it is turned: yaw, pitch (its nose down as it gathers speed), roll (into its turn). */
export const LEAN: readonly Key[] = [
  [1.3, 0, 0, 0],
  [1.7, 0.02, 0.025, -0.03],
  [2.2, -0.14, -0.01, 0.02],
  [3.1, -0.95, -0.07, -0.18],
  [3.9, -1.5, -0.2, -0.22],
  [4.8, -1.62, -0.16, -0.04],
  [6, -1.6, -0.12, 0],
];
/** The camera, at the clearing's edge: its place, what it is on (over the ship's soles), its lens. */
export const WATCH: readonly Key[] = [
  [0, 33.5, 36.5, 41.5, 2],
  [2.6, 33.9, 36.6, 41.2, 2.2],
  [5, 34.6, 36.9, 41, 2.4],
];
/** Where it looks: at the ship as it was at that second. A little late, then not fast enough: the ship leaves its sight over the trees. */
export const FOLLOWS: readonly Key[] = [
  [0, 0],
  [2.8, 2.7],
  [3.8, 3.4],
  [5, 3.6],
];
/** Its hand's unrest, radians and metres, and its lens's degrees over the page's. */
export const HAND = { turn: 0.007, at: 0.035, fov: -14 } as const;
