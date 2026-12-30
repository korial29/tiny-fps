// `threat` (docs/CAVES.md "Scenes"), its numbers: the Dictator's guards bar his way to the ship (the user, 2026-12-29:
// "a cinematic, and a guard threatens us"; 2026-12-30: they stand there from the first, none runs in). Seconds from its start, metres, radians.
import type { Key } from './track';

/** From then on he is seen himself, before their halberds: the chief's face stays till he has said it all (the user, 2026-12-30), and a last look. */
export const FACED = 7.8;

/** The chief's face comes on the screen: before it they are seen from beside the player, coming on guard. */
export const CLOSE_UP = 3.4;

/**
 * From behind the player, on the side of the opening's middle: by the line from him to the chief, metres back from him, to the
 * side and over his ground; how much of the frame's middle is the ring's alone (0: he and the six share it); its pitch and fov.
 */
export const BESIDE: readonly Key[] = [
  [0, 4.5, 2, 1.95, 0, -0.03, -46],
  [1.3, 4.25, 2.02, 1.93, 0.12, -0.029, -47.5],
  [CLOSE_UP, 3.3, 2.1, 1.88, 0.9, -0.026, -52.5],
];
/** Stopped at an end of the opening, `far` from its middle, the camera is nearer to him by so much, clear of the rocks there. */
export const AT_END = { far: 4.4, nearer: 0.6 };

/** The chief's face, from under it, his halberd before him: from his own place, to his right, up, ahead of him; the yaw off straight at him, pitch, fov. */
export const FACE: readonly Key[] = [
  [CLOSE_UP, -0.35, 1.05, 2.4, 0.151, 0.2, -20],
  [4.6, -0.34, 1.06, 2.3, 0.156, 0.198, -21.2],
  [5.5, -0.31, 1.09, 2.16, 0.166, 0.191, -23.4],
  [6.5, -0.3, 1.1, 2.07, 0.171, 0.19, -25.2],
  [7.3, -0.29, 1.11, 1.97, 0.171, 0.188, -26.6],
  [FACED, -0.29, 1.12, 1.93, 0.171, 0.187, -27.2],
];

/**
 * Then behind the chief, over his left shoulder, between him and the man at his back, clear of the ship: the player, alone before
 * their halberds. By the line from him to the chief: metres past the chief, to its side, over their ground; then how far off the
 * player it looks towards the chief, its pitch and fov.
 */
export const BEHIND: readonly Key[] = [
  [FACED, 1.85, 1.05, 1.66, 0.2, 0, -41],
  [9.1, 1.68, 0.98, 1.66, 0.21, 0, -43.5],
];
/** Where he is taken to stand when nobody says. */
export const STANDS: readonly [x: number, y: number, z: number] = [69.8, 35, 52.5];
/** The opening's middle. */
export const MIDDLE = 53.4;
/**
 * So long before he lifts his halberd each of the men turns his head to the player; the chief, seconds into the scene; his eyes are
 * where the camera will have his face so long `ahead` of it.
 */
export const SEES = { men: 0.35, chief: 1, ahead: 0.7 };
/** How far from his place a guard may be found and be on it still, metres. */
export const ON_PLACE = 0.4;
