// The pistol's shots on a foe (the user, 2026-12-12: a feeling of power, a shot for every click): a
// marine in the pose-report yard, his pistol in hand, a foe 5 m ahead facing him, struck on one
// shoulder then the other, then by a series. Motion: --frames 110 --warmup 50. Never move a camera:
// add one.
const HITS = [
  [1, 0.22],
  [1.5, -0.22],
  [2, 0.15],
  [2.125, 0.2],
  [2.25, -0.2],
  [2.375, 0.2],
];
export default {
  kind: 'scene',
  page: {
    role: 'marine',
    body: 0,
    move: 'idle',
    zap: { foe: 5, hits: HITS },
    set: { ammo: 30, mag: 15 },
  },
  cams: {
    // His own eyes, the camera's feel on: the gun's kick, the view's, the splash.
    gunfp: { fp: { pitch: -0.05, fov: 70, feel: true }, settle: 65 },
    // The foe close, from ahead on his right: the shoulder thrown back, the splash.
    gunfoe: { eye: [-1.6, 1.6, 37.2], at: [0, 1.15, 35], fov: 45, settle: 65 },
    // The foe from above: which shoulder goes.
    guntop: { eye: [0, 4.2, 36.2], at: [0, 1.2, 35], fov: 40, settle: 65 },
    // The plasma pistol's top as his own eyes see it looking down at it (the user, 2026-12-15:
    // after a reference): the deck, the rod, the screen at its back, the front block's sight.
    plasmatop: { fp: { pitch: -0.05, fov: 70, aim: [-12, -30] }, settle: 65 },
    // The same look closer, on the gun alone: the screen's digits, the deck's panel, the rod.
    plasmadeck: { fp: { pitch: -0.05, fov: 30, aim: [-33, -26] }, settle: 65 },
    // The pistol close from his left, another player's view: its flank, the wheel, the fins.
    plasmaside: { eye: [-0.55, 1.52, 39.45], at: [0.15, 1.5, 39.45], fov: 26, settle: 65 },
    // The shooter himself as another player sees him (the user, 2026-12-21: his pistol hold is not
    // human in third person): from his left, from ahead on his right, and from behind his right.
    hold3pside: { eye: [-2.6, 1.4, 39.6], at: [0, 1.15, 39.6], fov: 40, settle: 65 },
    hold3pfront: { eye: [1.6, 1.5, 37.4], at: [0, 1.15, 39.6], fov: 40, settle: 65 },
    hold3pback: { eye: [1.4, 1.8, 42.4], at: [0, 1.2, 39.4], fov: 40, settle: 65 },
    // Wider from his left, for him running at the foe as he fires (--keys FORWARD:1-1.5 --frames 50
    // --warmup 60): the hold on the run, the stride under it.
    hold3prun: { eye: [-5, 1.5, 37.8], at: [0, 1.1, 37.8], fov: 50, settle: 65 },
  },
  defaults: ['gunfp', 'gunfoe', 'guntop'],
};
