// Landfall's animals (src/client/fauna/): `see` keeps the camera by one of them (demo/shots/step.ts), `me` brings the
// own player beside it so many seconds after the reset, which startles it.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
/** By the i-th of a kind, `off` metres from it. */
const by = (kind, i, off, fov = 40) => ({
  ...free([0, 0, 0], [0, 0, 0], fov),
  fauna: { see: [kind, i], off },
});

export const FAUNA = {
  // On the strand at eye height, over the sea: the gulls in the air.
  fauna_gulls: free([37, 2, 222], [22, 11, 182], 60),
  // Along the shore, the standing ones at the water's edge before the camera.
  fauna_shore: free([38, 1.9, 190], [30, 2.5, 176]),
  // A flying one, close; from under it; a standing one, from its side and at three quarters.
  fauna_gull: by('gull', 12, [1.6, 0.5, 1.4]),
  fauna_gull_under: by('gull', 12, [1.1, -1.8, 0.9]),
  fauna_gull_stand: by('gull', 0, [1.1, 0.35, 0.8], 32),
  fauna_gull_stand2: by('gull', 0, [-0.9, 0.3, 1.0], 32),
  // One that takes off as the own player comes, a second in.
  fauna_takeoff: {
    ...free([39, 1.6, 178], [34.1, 1.3, 182], 60),
    fauna: { me: [1.2, [36, 0.3, 181]] },
  },
  // A crab from a standing man's eyes 3 m off, and close; one that runs from the own player.
  fauna_crab_stand: by('crab', 0, [2.4, 1.6, 0.9], 60),
  fauna_crab: by('crab', 0, [0.3, 0.32, -0.42], 40),
  fauna_crab_top: by('crab', 0, [0.05, 0.6, 0.1], 40),
  fauna_crab_run: {
    ...free([35.2, 1.7, 185], [32.6, 0.1, 184.1], 45),
    fauna: { me: [1, [34.4, 0.3, 184.6]] },
  },
  // Butterflies in the forest, from its path, and one close.
  fauna_butterflies: free([97.5, 4.3, 187.8], [104, 4, 187.2], 60),
  fauna_butterfly_man: by('butterfly', 0, [-2.6, 0.6, 1], 60),
  fauna_butterfly: by('butterfly', 0, [0.35, 0.3, 0.35], 30),
};
