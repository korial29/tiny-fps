// `escape` (docs/CAVES.md "He gets away"), its numbers: the chief of the Dictator's guards, beaten, says his last word and teleports
// away (the user, 2026-12-31). Seconds from the scene's start, metres, radians; its length is shared/caves/data.ts SCENE_TICKS.

/** His last line starts. */
export const SAYS = 1.6;
/** From then on he is no longer there: not drawn, though the room has him till the scene's end. */
export const VANISH = 5.3;

/**
 * The fixed camera on him: over his ground, what it looks at of him, its fov; then where it may stand, the first that has him in full
 * view: radians round him from the player's side, each at every distance before the next.
 */
export const CAMERA = {
  up: 1.35,
  to: 1.12,
  fov: -20,
  round: [0.75, -0.75, 1.1, -1.1, 1.5, -1.5, 0.5, -0.5, 2, -2, 2.6, -2.6, Math.PI],
  far: [3.6, 3, 4.2, 2.4],
} as const;
/** Clear round the camera, and round the player's middle to either side of its line to him, metres. */
export const ROOM = { camera: 0.45, man: 0.65 };
/** Parts of him that nothing may hide, metres over his feet. */
export const SEEN = [0.4, 1.1, 1.8] as const;
