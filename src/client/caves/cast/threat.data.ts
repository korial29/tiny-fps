// `threat` (docs/CAVES.md "Scenes"), its numbers: the Dictator's guards bar his way to the ship (the user, 2026-12-29:
// "a cinematic, and a guard threatens us"). Seconds from its start, metres in the level's own frame, radians.
import type { Key } from './track';

/** From then on he is seen himself, before their halberds: the chief's face stays till he has said it all (the user, 2026-12-30), and a last look. */
export const FACED = 7.8;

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
    [4.6, 78.7, 36.06, 53.34, -1.415, 0.198, -21.2],
    [5.5, 78.84, 36.09, 53.31, -1.405, 0.191, -23.4],
    [6.5, 78.93, 36.1, 53.3, -1.4, 0.19, -25.2],
    [7.3, 79.03, 36.11, 53.29, -1.4, 0.188, -26.6],
    [FACED, 79.07, 36.12, 53.29, -1.4, 0.187, -27.2],
  ],
];

/**
 * Then behind the chief, over his left shoulder: the player, alone before three halberds, wherever in the opening he was
 * stopped (nine metres of it). By the line from him to the chief: metres past the chief, to its side, over their ground;
 * then how far off the player it looks towards the chief, its pitch and fov.
 */
export const BEHIND: readonly Key[] = [
  [FACED, 3.5, 0.92, 1.72, 0.1, -0.015, -42],
  [9.1, 3.15, 0.86, 1.69, 0.1, -0.012, -45],
];
/** Where he is taken to stand when nobody says. */
export const STANDS: readonly [x: number, y: number, z: number] = [69.8, 35, 52.5];
