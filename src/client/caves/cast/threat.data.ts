// `threat` (docs/CAVES.md "Scenes"), its numbers: the Dictator's guards bar his way to the ship (the user, 2026-12-29:
// "a cinematic, and a guard threatens us"). Seconds from its start, metres in the level's own frame, radians.
import type { Key } from './track';

/** From then on he is seen himself, before their halberds. */
export const FACED = 6.4;

/** The way of each of host.ts GUARDS, x, y, z and his yaw: he ends where the room has him (shared/caves/places.ts GUARDS). */
export const WAYS: readonly (readonly Key[])[] = [
  [
    [0, 88.5, 35, 53, 1.571],
    [0.5, 88.5, 35, 53, 1.571],
    [3.6, 81, 35, 53, 1.571],
  ],
  [
    [0, 80.2, 35, 39.4, 3.1],
    [0.3, 80.2, 35, 39.4, 3.1],
    [2.6, 82, 35, 46, 1.95],
    [3.1, 82.6, 35, 47, 1.571],
  ],
  [
    [0, 81.8, 35, 66.2, 0],
    [0.6, 81.8, 35, 66.2, 0],
    [2.9, 82.8, 35, 59.4, 0.6],
    [3.4, 83, 35, 58.4, 1.571],
  ],
];

/** When each starts what he does with his halberd (guards/data/threat.ts): as he comes to a stop, before his last step. */
export const STOPS = [3.55, 3.05, 3.4];

/** The camera's shots, each from its first key to the next shot's: x, y, z, yaw, pitch, fov over the page's. */
export const SHOTS: readonly (readonly Key[])[] = [
  // From where he comes out: they come out of both clefts and round the open ground.
  [
    [0, 71.5, 36.5, 52.4, -1.62, -0.03, -14],
    [3.4, 74, 36.4, 52.7, -1.6, -0.02, -22],
  ],
  // The chief's face, from under it, his halberd before him.
  [
    [3.4, 78.6, 36.05, 53.35, -1.42, 0.2, -20],
    [FACED, 78.95, 36.1, 53.3, -1.4, 0.19, -26],
  ],
  // Behind the chief: the player, alone before three halberds.
  [
    [FACED, 84.4, 36.9, 54.3, 1.5, -0.08, -22],
    [8, 83.9, 36.85, 54.2, 1.5, -0.08, -26],
  ],
];
