// `threat` (docs/CAVES.md "Scenes"), its numbers: the Dictator's guards bar his way to the ship (the user, 2026-12-29:
// "a cinematic, and a guard threatens us"). Seconds from its start, metres in the level's own frame, radians.
import type { Key } from './track';

/** From then on he is seen himself, before their rifles. */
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
    [2.6, 82, 35, 46, 2.4],
    [3.1, 82.6, 35, 47, 1.571],
  ],
  [
    [0, 81.8, 35, 66.2, 0],
    [0.6, 81.8, 35, 66.2, 0],
    [2.9, 82.8, 35, 59.4, 0.6],
    [3.4, 83, 35, 58.4, 1.571],
  ],
];

/** The camera's shots, each from its first key to the next shot's: x, y, z, yaw, pitch, fov over the page's. */
export const SHOTS: readonly (readonly Key[])[] = [
  // Over his shoulder: they come out of both clefts and round the open ground.
  [
    [0, 68.5, 37.3, 51.2, -1.62, -0.12, 0],
    [3.4, 70, 36.9, 51.6, -1.6, -0.08, -4],
  ],
  // The chief's helmet, from under it.
  [
    [3.4, 78.7, 36.1, 53.9, -1.2, 0.18, -22],
    [6.4, 79, 36.15, 53.8, -1.18, 0.17, -27],
  ],
  // Behind the chief: the player, alone before three rifles.
  [
    [FACED, 83.3, 37, 54, 1.5, -0.1, -12],
    [8, 82.9, 36.95, 53.9, 1.5, -0.1, -15],
  ],
];
