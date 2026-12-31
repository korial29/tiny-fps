// A wave of the Dictator's guards on the palace's floor (demo/shots-wave.ts; the user, 2026-12-31), five as in the last one, in the
// pixel mode the game is played in. Fixed cameras: never move one, add one. Eyes stand 1.7 m over the floor.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
/** Toward red's gate, where the players come from. */
const FACING = 180;
const [ALL, HALF] = [['stand'], ['stand', 'run', 'thrust', 'swing', 'run']];

export default {
  kind: 'map',
  page: {
    ...{ map: 'palace', mode: 'boss', wave: true, pixel: true },
    squad: [
      [0, 1, 0, 1, FACING],
      [-1.9, 1, -0.7, 1, FACING - 10],
      [1.9, 1, -0.9, 1, FACING + 12],
      [-3.7, 1, -2.4, 1, FACING - 20],
      [3.8, 1, -2.2, 1, FACING + 20],
    ],
  },
  defaults: ['near', 'close', 'far', 'run', 'strike', 'dead'],
  cams: {
    // The first of them close; before them at a halberd's reach and a half; 15 m off; and 15 m off with their backs to the terrace's light.
    close: { ...free([0.6, 1.7, 4.4], [0, 1.1, 0]), wave: ALL },
    near: { ...free([1.1, 1.7, 2.6], [0, 1.25, 0], 50), wave: ALL },
    far: { ...free([0, 1.7, 15], [0, 1.4, 0]), wave: ALL },
    back: { ...free([1, 1.7, -8], [0, 1.2, 0]), wave: ALL },
    // From red's terrace as the fight starts, 27 m off, the throne over them.
    gate: { ...free([2, 2.9, 27], [0, 3, -10]), wave: ALL },
    run: { ...free([-5, 1.7, 5], [0, 1, 0]), wave: ['run'] },
    // As the thrust and the swing strike.
    strike: { ...free([0.6, 1.7, 5], [0, 1.1, 0]), wave: ['thrust', 'swing'], settle: 34 },
    strikeside: { ...free([7, 1.7, 1], [0, 1.1, 0]), wave: ['thrust', 'swing'], settle: 34 },
    // One of each together, 8 m off.
    fight: { ...free([-2, 1.7, 8], [0, 1.1, 0]), wave: HALF },
    dead: { ...free([0.6, 1.7, 5], [0, 0.3, 0]), wave: ['dead'], settle: 110 },
  },
};
