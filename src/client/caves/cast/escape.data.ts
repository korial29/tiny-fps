// `escape` (docs/CAVES.md "He gets away"), its numbers: the chief of the Dictator's guards, beaten, says his last word and teleports
// away (the user, 2026-12-31). Seconds from the scene's start, metres, radians; its length is shared/caves/data.ts SCENE_TICKS.

import type { Key } from './track';

/** His last line starts; it lasts 3.79 s. */
export const SAYS = 1.6;
/** The energy starts to gather round him: he plants himself, his blade lights again. */
export const CHARGE = 5.15;
/** From then on he is no longer there: not drawn, though the room has him till the scene's end. */
export const VANISH = 6.15;

/**
 * Its one camera, slow and never cut: all of him as he goes down on his knee, his face for his line, then all of him, the ground and the air
 * round him before he is gone, and the empty place. At each time: how far in it is (0 `far`, 1 `near`), how far round him it has
 * drifted (radians), its height, and how much it looks at his face, not at the whole of him.
 */
export const RAIL: readonly Key[] = [
  [0, 0, 0, 1.3, 0],
  [0.6, 0.1, -0.02, 1.24, 0.05],
  [SAYS, 0.78, -0.08, 1.14, 0.85],
  [2.6, 0.93, -0.11, 1.12, 1],
  [4.1, 1, -0.14, 1.16, 1],
  [4.9, 0.9, -0.13, 1.18, 0.9],
  [5.35, 0.7, -0.1, 1.22, 0.62],
  [VANISH - 0.1, 0.02, 0.02, 1.45, 0],
  [7.6, -0.04, 0.06, 1.5, 0],
];
/** When each place on its way must be clear, seconds. */
export const STOPS = [0, SAYS, 4.1, VANISH] as const;
export const CAMERA = {
  /**
   * Where it may stand, the first that has him in full view all along: radians round him from the player's side (his face is to him), over
   * his left shoulder first, his halberd being on his right; each at every distance before the next.
   */
  round: [0.4, -0.55, 0.6, -0.75, 0.25, 0.8, 1, -1, 1.35, -1.35, 1.75, -1.75, 2.2, -2.2, 2.7, -2.7],
  far: [3.3, 2.9, 3.7, 2.5],
  near: 1.32,
  /** All of him in the frame: from the ground so far before him to so high over it, metres, and degrees to spare. */
  whole: { before: 1.45, tall: 2.45, spare: 3 },
  /** His face: how far ahead of his place it is and how high, his halberd's side, metres; the lens on it, degrees over the page's. */
  face: { ahead: 0.19, up: 1.12, aside: 0.05, fov: -40 },
} as const;
/** Clear round the camera, metres. */
export const ROOM = 0.4;
/** From so far round him on (radians) his face is turned from the camera: what a radian more is worth, in metres of leaves before him. */
export const ASIDE = { from: 0.6, by: 0.5 };
/** Parts of him that nothing may hide, metres over his feet. */
export const SEEN = [0.35, 0.8, 1.2, 1.8] as const;
/** The last blow may find him turned from the player, or in the air: seconds he takes to face him; how fast he falls (m/s2). */
export const TURNS = 0.5;
export const FALLS = 14;
