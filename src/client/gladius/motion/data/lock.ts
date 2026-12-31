// The marine blade to blade with a foe (a saber lock, docs/WEAPON.md): his sabre crossed with the foe's by the right hand alone,
// the shield sprung open on the left forearm and pushed at the hands behind the foe's blade. Metres to his right, up and ahead, as
// rows.ts has them; from the middle of his shoulders, or from his own eyes. The grip and the blade's way are the lock's own.
import type { Arms } from './holds';

type Braced = Pick<Arms, 'edge' | 'elbowR' | 'wrist' | 'faces' | 'elbowL'>;

/** His right hand from the middle of his shoulders, and how much farther ahead with his chest's drive. */
export const GRIPS = [0.14, -0.12, 0.42, 0.055] as const;
/** How far up the blade from the middle of the fist the foe's crosses it. */
export const BITES = 0.3;

/** The left forearm lies across his chest, its shield flat against the foe's fists. */
export const LOCKED: Braced = {
  edge: [-0.35, -0.2, 1.2],
  elbowR: [1.15, -0.7, -0.9],
  wrist: [-0.06, -0.03, 0.29],
  faces: [-0.02, 0.27, 1.1],
  elbowL: [-1.5, -0.18, 0.2],
};
/** The same from his own eyes: lower, for him to see over it. */
export const LOCKED_OWN: Braced = {
  edge: [-0.31, -0.72, 1.46],
  elbowR: [0.85, -0.13, 0.11],
  wrist: [-0.09, -0.235, 0.25],
  faces: [-0.33, 0.1, 1.02],
  elbowL: [-1.94, -0.48, 0.53],
};

/** What the struggle does to the left arm: ahead and up with the chest's drive, ahead with each heave, and its own strain [metres, beats a second]. */
export const PUSHES = {
  drive: 0.03,
  up: 0.1,
  heave: 0.3,
  strain: [0.012, 1.3],
  shake: [0.0025, 9.7],
} as const;
